import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { platform } from "../server.js";
import { SignJWT } from "jose";

const base = "/v1/shop/test";
const password = "test-only-long-password";
const col = (name, type, options = {}) => ({ name, type, nullable: false, unique: false, primaryKey: false, ...options });
const pk = col("id", "integer", { primaryKey: true });
const draft = {
  version: 1,
  name: "Shop",
  dialect: "sqlite",
  tables: [
    { name: "customers", columns: [pk, col("name", "varchar"), col("email", "varchar", { nullable: true, unique: true })] },
    { name: "orders", columns: [pk, col("customer_id", "integer", { reference: { table: "customers", column: "id" } })] },
  ],
};

async function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "ud-platform-"));
  let app = await platform({ root });
  const key = readFileSync(join(root, "admin-key"), "utf8").trim();
  const dir = join(root, "workspaces", "shop", "test");
  t.after(async () => {
    await app.close();
    rmSync(root, { recursive: true, force: true });
  });
  async function send(method, path, token, payload, expected = 200) {
    const headers = {};
    if (token) headers.authorization = "Bearer " + token;
    if (Buffer.isBuffer(payload)) headers["content-type"] = "application/octet-stream";
    const response = await app.inject({ method, url: path, headers, payload });
    assert.equal(response.statusCode, expected, method + " " + path + " " + response.statusCode + " expected " + expected);
    if (response.headers["content-type"]?.includes("application/json")) return response.json();
    return response.rawPayload;
  }
  const call = (method, path, ...args) => send(method, base + path, ...args);
  const enable = (enabled) => send("PUT", "/drivers/sqlite", key, { enabled });
  await send("PUT", "/projects/shop/test", key);
  async function invite(role, email = role + "@example.com") {
    const data = await call("POST", "/invite", key, { email, role });
    await call("POST", "/redeem", null, { ticket: data.ticket, password });
    const pair = await call("POST", "/login", null, { email, password });
    return { ...pair, ...data, email };
  }
  return {
    root,
    dir,
    key,
    call,
    send,
    enable,
    invite,
    app,
    async restart() {
      await app.close();
      app = await platform({ root });
    },
  };
}

test("F-017/018 · server policy defaults off, persists, denies non-operators and fails closed", async (t) => {
  const { root, key, call, send, enable, restart, invite } = await fixture(t);
  const policy = await send("GET", "/drivers", key);
  assert.deepEqual(policy.enabled, []);
  assert.ok(policy.drivers.includes("mysql") && policy.drivers.includes("sqlite"));
  await send("PUT", "/drivers/mysql", null, { enabled: true }, 403);
  const admin = await invite("admin");
  await send("PUT", "/drivers/mysql", admin.access, { enabled: true }, 403);
  await send("PUT", "/drivers/fake", key, { enabled: true }, 400);
  await send("PUT", "/projects/shop/production", admin.access, undefined, 403);
  await send("PUT", "/projects/shop/unknown", key, undefined, 400);
  await call("POST", "/publish", key, draft, 403);
  await enable(true);
  assert.equal(readFileSync(join(root, "policy", "enabled"), "utf8"), "sqlite\n");
  await call("POST", "/publish", key, draft);
  await restart();
  assert.deepEqual((await send("GET", "/drivers", key)).enabled, ["sqlite"]);
  await call("GET", "/data/orders", admin.access);
  await enable(false);
  await call("GET", "/data/orders", admin.access, undefined, 403);
  unlinkSync(join(root, "policy", "enabled"));
  await call("GET", "/data/orders", admin.access, undefined, 500);
});

test("F-010/011/012/013 · approval, role changes, refresh rotation, suspension, recovery and logout", async (t) => {
  const { key, call } = await fixture(t);
  const email = "new@example.org";
  const login = { email, password };
  await call("POST", "/signup", null, login);
  await call("POST", "/login", null, login, 401);
  const [user] = await call("GET", "/users?q=new", key);
  assert.equal(user.status, "pending");
  assert.equal(user.password, undefined);
  const path = "/users/" + user.id;
  await call("PATCH", path, key, { status: "active" });
  const original = await call("POST", "/login", null, login);
  const next = await call("POST", "/refresh", null, { refresh: original.refresh });
  await call("POST", "/refresh", null, { refresh: original.refresh }, 401);
  await call("GET", "/tables", original.access, undefined, 401);
  await call("GET", "/users", next.access, undefined, 403);
  await call("PATCH", path, key, { role: "writer" });
  await call("GET", "/tables", next.access, undefined, 401);
  const writer = await call("POST", "/login", null, login);
  await call("PATCH", path, key, { status: "suspended" });
  await call("GET", "/tables", writer.access, undefined, 401);
  await call("POST", "/refresh", null, { refresh: writer.refresh }, 401);
  await call("POST", "/login", null, login, 401);
  await call("PATCH", path, key, { status: "active" });
  const before = await call("POST", "/login", null, login);
  const { ticket } = await call("POST", path + "/ticket", key);
  const reset = { ticket, password: "another-test-password" };
  await call("POST", "/redeem", null, reset);
  await call("POST", "/redeem", null, reset, 401);
  await call("GET", "/tables", before.access, undefined, 401);
  await call("POST", "/login", null, login, 401);
  const after = await call("POST", "/login", null, { email, password: reset.password });
  await call("POST", "/logout", after.access);
  await call("GET", "/tables", after.access, undefined, 401);
});

test("F-013/017 · environment and project boundaries, expired access and refresh", async (t) => {
  const { key, dir, call, send, invite } = await fixture(t);
  const admin = await invite("admin");
  const api = await call("POST", "/keys", admin.access, { label: "dev", scope: "reader" });
  for (const target of ["shop/production", "other/test"]) {
    await send("PUT", "/projects/" + target, key);
    await send("GET", "/v1/" + target + "/tables", admin.access, undefined, 401);
    await send("GET", "/v1/" + target + "/tables", api.token, undefined, 401);
    assert.deepEqual(await send("GET", "/v1/" + target + "/users", key), []);
  }
  const expired = await new SignJWT({ sid: admin.sid })
    .setSubject(admin.id)
    .setProtectedHeader({ alg: "HS256" })
    .setAudience("shop/test")
    .setIssuer("universal-platform")
    .setExpirationTime(1)
    .sign(Buffer.from(readFileSync(join(dir, "signing-key"), "utf8").trim()));
  await call("GET", "/tables", expired, undefined, 401);
  const db = new DatabaseSync(join(dir, "app.sqlite"));
  db.exec("UPDATE sessions SET expires=1");
  db.close();
  await call("POST", "/refresh", null, { refresh: admin.refresh }, 401);
  await call("GET", "/tables", admin.access, undefined, 401);
});

test("F-009/012/016 · REST, keys, constraints, explicit publication and transaction rollback", async (t) => {
  const { key, call, enable } = await fixture(t);
  await enable(true);
  const createKey = (scope) => call("POST", "/keys", key, { scope, label: "website" });
  const reader = await createKey("reader");
  const writer = await createKey("writer");
  assert.equal(JSON.stringify(await call("GET", "/keys", key)).includes(reader.token), false);
  await call("POST", "/publish", writer.token, draft, 403);
  await call("POST", "/publish", key, { ...draft, dialect: "mysql" }, 400);
  const paths = await call("POST", "/publish", key, draft);
  assert.equal(paths[0], base + "/data/customers");
  await call("POST", "/publish", key, { ...draft, tables: [{ name: "extra", columns: [pk] }, draft.tables[0]] }, 409);
  await call("GET", "/data/extra", reader.token, undefined, 404);
  await call("GET", "/data/users", writer.token, undefined, 404);
  await call("GET", "/data/customers", null, undefined, 401);
  await call("POST", "/data/customers", reader.token, { name: "test" }, 403);
  await call("POST", "/data/customers", writer.token, { invalid: "field" }, 400);
  await call("POST", "/data/orders", writer.token, { customer_id: 99 }, 409);
  const item = await call("POST", "/data/customers", writer.token, { name: "O'Brien" });
  assert.equal(item.id, 1);
  assert.deepEqual(await call("GET", "/data/customers/1", reader.token), item);
  assert.equal((await call("PATCH", "/data/customers/1", writer.token, { name: "Edited" })).name, "Edited");
  assert.equal((await call("GET", "/data/customers?limit=5", reader.token)).length, 1);
  const rotated = await call("POST", "/keys/" + writer.id + "/rotate", key);
  await call("GET", "/tables", writer.token, undefined, 401);
  await call("DELETE", "/data/customers/1", rotated.token);
  await call("DELETE", "/keys/" + writer.id, key);
  await call("GET", "/tables", rotated.token, undefined, 401);
});

test("F-014 · private ownership, public downloads, duplicate and unauthorized deletes", async (t) => {
  const { key, call, invite } = await fixture(t);
  const owner = await invite("writer");
  const other = await invite("writer", "other@example.org");
  const payload = Buffer.from([0, 1, 255]);
  for (const bucket of ["private", "public"]) {
    const path = "/files/" + bucket + "/sample.bin";
    await call("POST", "/buckets/" + bucket, key, { public: bucket === "public" });
    await call("PUT", path, owner.access, payload);
    await call("PUT", path, other.access, payload, 409);
    if (bucket === "private") {
      await call("GET", path, null, undefined, 401);
      await call("GET", path, other.access, undefined, 404);
    } else assert.deepEqual(await call("GET", path), payload);
    assert.deepEqual(await call("GET", path, owner.access), payload);
    await call("DELETE", path, other.access, undefined, 404);
    await call("DELETE", path, owner.access);
    await call("GET", path, owner.access, undefined, 404);
  }
});

test("F-015 · authorized event stream, cursor replay, revocation", { timeout: 15000 }, async (t) => {
  const { app, key, call, enable } = await fixture(t);
  await enable(true);
  await call("POST", "/publish", key, draft);
  const reader = await call("POST", "/keys", key, { scope: "reader", label: "events" });
  await call("GET", "/events/customers", null, undefined, 401);
  const url = await app.listen({ host: "127.0.0.1", port: 0 });
  const controller = new AbortController();
  t.after(() => controller.abort());
  const subscribe = async (cursor) => {
    const stream = await fetch(url + base + "/events/customers", { signal: controller.signal, headers: { authorization: "Bearer " + reader.token, "Last-Event-ID": String(cursor) } });
    assert.equal(stream.status, 200);
    const client = stream.body.pipeThrough(new TextDecoderStream()).getReader();
    await client.read();
    return client;
  };
  const first = await subscribe(0);
  try {
    await call("POST", "/data/customers", key, { name: "New" });
    assert.match((await first.read()).value, /INSERT/);
    await first.cancel();
    await call("PATCH", "/data/customers/1", key, { name: "Changed" });
    await call("DELETE", "/data/customers/1", key);
    const second = await subscribe(1);
    let result = "";
    while (!result.includes("DELETE")) result += (await second.read()).value;
    assert.match(result, /UPDATE/);
    assert.doesNotMatch(result, /INSERT/);
    await call("DELETE", "/keys/" + reader.id, key);
    assert.equal((await second.read()).done, true);
  } finally {
    controller.abort();
  }
});

test("F-009 · real Project Studio template publishes a matching REST contract", async (t) => {
  const { createProject } = await import("../../../apps/desktop/src/lib/projectStudio/projectStudio.ts");
  const { key, call, enable } = await fixture(t);
  await enable(true);
  const project = createProject("shop", "sqlite");
  const urls = await call("POST", "/publish", key, { version: 1, ...project });
  assert.equal(urls.length, project.tables.length);
  const spec = await call("GET", "/openapi.json", key);
  assert.ok(spec.paths["/data/products/{id}"].patch);
  assert.ok(spec.paths["/data/customers"].post);
  await call("POST", "/data/products", key, { name: "Apple", sku: "A1", unit_price: 1.25 });
  await call("POST", "/data/products", key, { name: "Pear", sku: "A1", unit_price: 2 }, 409);
  await call("POST", "/data/products", key, { name: "Pear", sku: "P", unit_price: "2" }, 400);
  await call("POST", "/publish", key, { ...draft, tables: [{ name: "bad name", columns: [pk] }] }, 400);
});

test("F-011/012 · admin actions, invalid credentials, cross-origin requests and private key visibility", async (t) => {
  const { app, key, call, invite } = await fixture(t);
  const reader = await invite("reader");
  await call("POST", "/keys", reader.access, { scope: "writer", label: "editor" }, 403);
  await call("POST", "/invite", reader.access, { role: "admin", email: "new@example.org" }, 403);
  await call("POST", "/keys", key, { scope: "admin", label: "bad scope" }, 400);
  await call("GET", "/users", "invalid-token", undefined, 401);
  const response = await app.inject({ method: "GET", url: "/drivers", headers: { origin: "https://different.example", authorization: "Bearer " + key } });
  assert.equal(response.statusCode, 403);
  assert.ok(!response.body.includes(key));
  const page = await app.inject("/");
  assert.equal(page.statusCode, 200);
  assert.ok(!page.body.includes(key));
  assert.ok(page.headers["content-security-policy"].includes("frame-ancestors 'none'"));
});

test("server-side rate limit on repeated login attempts", async (t) => {
  const { call } = await fixture(t);
  for (let i = 0; i < 15; i++) await call("POST", "/login", null, {}, 400);
  await call("POST", "/login", null, {}, 429);
});

test("API data, keys and signing material stay isolated across environments", async (t) => {
  const { root, key, send, call, enable } = await fixture(t);
  await enable(true);
  await send("PUT", "/projects/shop/development", key);
  await send("POST", "/v1/shop/development/publish", key, draft);
  await send("POST", "/v1/shop/development/data/customers", key, { name: "only-in-dev" });
  await call("POST", "/publish", key, draft);
  assert.deepEqual(await call("GET", "/data/customers", key), []);
  const signing = (env) => readFileSync(join(root, "workspaces", "shop", env, "signing-key"), "utf8");
  assert.notEqual(signing("development"), signing("test"));
});
