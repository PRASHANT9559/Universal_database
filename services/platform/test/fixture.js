import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { platform } from "../server.js";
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

async function fixture(t, options = {}) {
  const root = mkdtempSync(join(tmpdir(), "ud-platform-"));
  let app = await platform({ root, ...options });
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
      app = await platform({ root, ...options });
    },
  };
}

export { base, password, draft, pk, fixture };
