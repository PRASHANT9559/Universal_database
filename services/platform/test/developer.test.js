import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { deliver } from "../hooks.js";
import { fixture, base, password, draft } from "./fixture.js";

const settings = (values) => ({ "shop/test": values });

test("F-019 · GraphQL uses the same published rows, access roles and driver switch as REST", async (t) => {
  const { call, enable, key } = await fixture(t);
  await enable(true);
  await call("POST", "/publish", key, draft);
  const reader = (await call("POST", "/keys", key, { label: "test", scope: "reader" })).token;
  const writer = (await call("POST", "/keys", key, { label: "writer", scope: "writer" })).token;
  const write = { query: "mutation Add($name:String!){ insert_customers(values:{name:$name}) { id name }}", variables: { name: "Abhi" } };
  await call("POST", "/graphql", reader, write, 403);
  assert.deepEqual((await call("POST", "/graphql", writer, write)).data.insert_customers, { id: "1", name: "Abhi" });
  const query = { query: "{ list_customers(limit:2){name} }" };
  assert.equal((await call("POST", "/graphql", reader, query)).data.list_customers[0].name, "Abhi");
  const patch = { query: 'mutation {update_customers(id:1,values:{name:"Pooja"}){name}}' };
  assert.ok((await call("POST", "/graphql", writer, patch)).data);
  assert.equal((await call("GET", "/data/customers/1", reader)).name, "Pooja");
  assert.ok((await call("POST", "/graphql", reader, { query: "{list_users{id}}" })).errors);
  assert.ok((await call("POST", "/graphql", writer, { query: "mutation {delete_customers(id:1){id}}" })).data);
  assert.deepEqual(await call("GET", "/data/customers", reader), []);
  await enable(false);
  await call("POST", "/graphql", reader, query, 403);
});

test("F-020 · versioned QuickJS execution, timeout, isolation and redacted history", async (t) => {
  const { key, call } = await fixture(t, { integrations: settings({ functions: { sum: { salt: "fixture-secret" } } }) });
  const reader = (await call("POST", "/keys", key, { scope: "reader", label: "client" })).token;
  const deploy = (source, cred = key, code = 200) => call("POST", "/functions/sum/deploy", cred, { source }, code);
  const run = (code = 200) => call("POST", "/functions/sum/invoke", reader, { x: 3 }, code);
  await deploy("v=>v", reader, 403);
  await deploy("invalid syntax", key, 400);
  await deploy("async () => 3", key, 400);
  await deploy("(input, secrets)=>({value:input.x+1, configured:!!secrets.salt, host:typeof process})");
  assert.deepEqual((await run()).result, { value: 4, configured: true, host: "undefined" });
  await deploy("v=>v.x*2");
  assert.equal((await run()).result, 6);
  await deploy("()=>{while(true){}}");
  await run(504);
  await call("POST", "/functions/sum/rollback", key, { version: 1 });
  assert.equal((await run()).result.value, 4);
  const logs = await call("GET", "/functions/sum/logs", key);
  assert.equal(logs.length, 4);
  assert.ok(logs.some((log) => log.status === "timeout"));
  assert.ok(!JSON.stringify(logs).includes("fixture-secret"));
});

test("F-021 · filtered durable outbox, signature, retries, terminal delivery record", async (t) => {
  const hooks = { billing: { url: "https://example.org/events", key: "abc".repeat(16) } };
  const { key, call, enable, dir, restart } = await fixture(t, { integrations: settings({ hooks }), dispatch: false });
  await enable(true);
  await call("POST", "/publish", key, draft);
  const spec = { table: "customers", action: "INSERT", destination: "billing" };
  await call("POST", "/hooks", key, { ...spec, destination: "unknown" }, 400);
  await call("POST", "/hooks", key, spec);
  await call("POST", "/data/customers", key, { name: "private value" });
  await call("PATCH", "/data/customers/1", key, { name: "updated" });
  await restart();
  const db = new DatabaseSync(join(dir, "app.sqlite"));
  const scope = { db, id: "shop/test" };
  try {
    let count = 0;
    const messages = [];
    const receiver = async (url, { body, headers }) => {
      messages.push({ url, body, headers });
      return new Response(null, { status: ++count === 2 ? 204 : 503 });
    };
    await deliver(scope, hooks, receiver, 100);
    await deliver(scope, hooks, receiver, 500);
    assert.equal(messages.length, 1);
    const { body, headers } = messages[0];
    assert.equal(
      headers["x-ud-signature"],
      "sha256=" +
        createHmac("sha256", hooks.billing.key)
          .update("100." + body)
          .digest("hex"),
    );
    assert.ok(!body.includes("private value"));
    await deliver(scope, hooks, receiver, 1500);
    await call("POST", "/data/customers", key, { name: "second" });
    for (let i = 1; i <= 5; i++) await deliver(scope, hooks, receiver, i * 300000);
    const history = await call("GET", "/deliveries", key);
    assert.deepEqual(
      history.map((r) => [r.result, r.attempts]),
      [
        ["failed", 5],
        ["delivered", 2],
      ],
    );
  } finally {
    db.close();
  }
});

for (const provider of ["google", "github"])
  test("F-026 · " + provider + " PKCE, cancellation, explicit linking and sign-in", async (t) => {
    const conf = { clientId: "client", secret: "test-secret", origin: "https://app.example.com" };
    const requests = [];
    const send = async (url, init) => {
      requests.push([String(url), String(init.body)]);
      if (String(url).includes("token")) return Response.json({ access_token: "sample", token_type: "Bearer" });
      return Response.json(provider === "google" ? { sub: "g-001" } : { id: 8021 });
    };
    const { app, invite, call } = await fixture(t, { integrations: settings({ oauth: { [provider]: conf } }), send });
    const user = await invite("reader");
    const path = base + "/oauth/" + provider;
    async function flow(link = false) {
      const res = await app.inject({ method: "POST", url: path + "/start", headers: link ? { authorization: "Bearer " + user.access } : {}, payload: { link } });
      const location = new URL(res.json().url);
      assert.ok(location.searchParams.get("code_challenge"));
      const state = location.searchParams.get("state");
      const cookie = res.headers["set-cookie"].split(";")[0];
      return (extra = "code=fixture", binding = cookie) => app.inject({ method: "GET", url: path + "/callback?state=" + state + "&" + extra, headers: { cookie: binding } });
    }
    const cancel = await flow();
    assert.ok((await cancel("error=access_denied")).json().cancelled);
    assert.equal((await cancel()).statusCode, 400);
    const login = await flow();
    assert.equal((await login("code=x", "ud_oauth=binding")).statusCode, 400);
    assert.equal((await login()).statusCode, 403);
    assert.equal((await (await flow(true))()).json().linked, provider);
    const pair = (await (await flow())()).json();
    await call("GET", "/tables", pair.access);
    assert.match(requests[0][1], /code_verifier=/);
  });

test("F-027 · mail verification, throttling, attempts, expiry and single-use recovery", async (t) => {
  const mailbox = [];
  let now = 100000;
  const { invite, call } = await fixture(t, { now: () => now, mail: async (_, mail) => mailbox.push(mail), integrations: settings({ smtp: { host: "smtp.example.org", from: "operator@example.org" } }) });
  const user = await invite("reader");
  const email = user.email;
  const request = (purpose) => call("POST", "/otp/request", null, { email, purpose });
  const confirm = (purpose, code, status = 200) => call("POST", "/otp/confirm", null, { email, purpose, code, password: password + "2" }, status);
  const code = () => mailbox.at(-1).text.match(/\d{6}/)[0];
  await request("verify");
  await request("verify");
  assert.equal(mailbox.length, 1);
  for (let i = 0; i < 5; i++) await confirm("verify", "000000", 401);
  await confirm("verify", code(), 401);
  now += 61000;
  await request("verify");
  now += 601000;
  await confirm("verify", code(), 401);
  await request("verify");
  await confirm("verify", code());
  await request("recover");
  await confirm("recover", code());
  await confirm("recover", code(), 401);
  await call("GET", "/tables", user.access, undefined, 401);
  await call("POST", "/login", null, { email, password: password + "2" });
});

test("F-028 · only operator can enumerate all environments", async (t) => {
  const { send, key, invite } = await fixture(t);
  await send("PUT", "/projects/other/production", key);
  const admin = await invite("admin");
  await send("GET", "/projects", admin.access, undefined, 403);
  assert.deepEqual(await send("GET", "/projects", key), ["other/production", "shop/test"]);
});

test("F-021 · automatic dispatcher resumes pending events after restart", { timeout: 10000 }, async (t) => {
  const hooks = { orders: { url: "https://example.org/receiver", key: "a".repeat(40) } };
  const messages = [];
  let available = false;
  const { call, key, enable, restart } = await fixture(t, {
    integrations: settings({ hooks }),
    send: async (_url, init) => {
      if (!available) return new Response(null, { status: 503 });
      messages.push(JSON.parse(init.body));
      return new Response(null, { status: 200 });
    },
  });
  await enable(true);
  await call("POST", "/publish", key, draft);
  await call("POST", "/hooks", key, { table: "customers", action: "INSERT", destination: "orders" });
  await call("POST", "/data/customers", key, { name: "demo" });
  await restart();
  available = true;
  for (let i = 0; i < 30 && !messages.length; i++) await new Promise((resolve) => setTimeout(resolve, 150));
  assert.equal(messages.length, 1);
  assert.equal(messages[0].scope, "shop/test");
  assert.equal((await call("GET", "/deliveries", key))[0].result, "delivered");
});

test("F-026/027 · unconfigured integrations fail closed", async (t) => {
  const { call } = await fixture(t);
  await call("POST", "/oauth/google/start", null, {}, 503);
  await call("POST", "/otp/request", null, { email: "user@example.org", purpose: "verify" }, 503);
});
