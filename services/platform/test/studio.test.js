import test from "node:test";
import assert from "node:assert/strict";
import { fixture, draft } from "./fixture.js";
import { offlineQueue } from "../sdk/offline/queue.mjs";
import { capacity } from "../automation.js";

test("F-039/040 · provider advice is inert, same sample plans, operator approval", async (t) => {
  const inputs = [];
  const { key, enable, call, invite } = await fixture(t, {
    integrations: { "shop/test": { ai: { url: "https://example.org/chat", model: "fixture" } } },
    send: async (_, o) => {
      inputs.push(o.body);
      return Response.json({ choices: [{ message: { content: "Review the scan" } }] });
    },
  });
  await enable(true);
  await call("POST", "/publish", key, draft);
  const admin = await invite("admin");
  await call("POST", "/studio/health", admin.access, { approved: true, analyze: true }, 403);
  await call("POST", "/studio/health", key, { analyze: true }, 409);
  const health = await call("POST", "/studio/health", key, { ai: true });
  assert.equal(health.advice, "Review the scan");
  await call("POST", "/studio/health", key, { analyze: true, approved: true });
  await call("POST", "/data/customers", key, { name: "private-value" });
  const query = { table: "customers", field: "name", value: "private-value", ai: true };
  const report = await call("POST", "/studio/optimize", key, query);
  assert.ok(report.match && report.beforeMs >= 0 && report.afterMs >= 0);
  assert.match(report.before.join(" "), /SCAN/);
  assert.match(report.after.join(" "), /SEARCH/);
  assert.ok(!inputs.join("").includes(query.value));
  await call("POST", "/studio/optimize", key, { ...query, apply: true }, 409);
  await call("POST", "/studio/optimize", key, { ...query, apply: true, approved: true });
});

test("F-041/042/043/048 · review plan, sandbox build, role and field filters", async (t) => {
  const { key, call, send, enable, invite } = await fixture(t, { integrations: { "shop/test": { ai: { url: "https://example.org/chat", model: "fixture" } } }, send: async () => Response.json({ choices: [{ message: { content: JSON.stringify(draft) } }] }) });
  await enable(true);
  const plan = await call("POST", "/studio/plan", key, { description: "shop orders", ai: true, role: "writer" });
  assert.equal(plan.tables[1].columns[1].reference.table, "customers");
  await call("POST", "/studio/build", key, plan, 409);
  await call("POST", "/studio/build", key, { ...plan, approved: true, tables: [plan.tables[0], plan.tables[0]] }, 400);
  assert.deepEqual(await call("GET", "/tables", key), []);
  await send("PUT", "/projects/shop/production", key);
  await send("POST", "/v1/shop/production/studio/build", key, { ...plan, approved: true }, 403);
  await call("POST", "/studio/build", key, { ...plan, approved: true });
  const reader = await invite("reader"),
    writer = await invite("writer");
  await call("GET", "/views/customers", reader.access, undefined, 403);
  await call("POST", "/data/customers", writer.access, { name: "Mira" });
  await call("POST", "/data/customers", writer.access, { name: "Ravi" });
  assert.equal((await call("GET", "/views/customers", writer.access)).length, 2);
  const spec = { route: "people", auth: "session", role: "reader", table: "customers", filter: "name", value: "Mira", fields: ["name"] };
  const preview = await call("POST", "/studio/view", key, spec);
  assert.deepEqual(preview.preview, [{ name: "Mira" }]);
  await call("GET", "/views/people?value=Mira", reader.access, undefined, 404);
  await call("POST", "/studio/view", key, { ...spec, approved: true, publish: true });
  assert.deepEqual(await call("GET", "/views/people?value=Mira", reader.access), preview.preview);
  const { token } = await call("POST", "/keys", key, { label: "read", scope: "reader" });
  await call("GET", "/views/people?value=Mira", token, undefined, 403);
});

test("F-045 · persisted offline edits, lost response, duplicate and conflict", async (t) => {
  const { key, call, enable, invite } = await fixture(t);
  await enable(true);
  await call("POST", "/publish", key, draft);
  const { access, id } = await invite("writer");
  const row = await call("POST", "/data/customers", access, { name: "First" });
  const map = new Map();
  const store = {
    get length() {
      return map.size;
    },
    key: (i) => [...map.keys()][i],
    getItem: (k) => map.get(k),
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
  let lost = true;
  const queue = () =>
    offlineQueue("https://example.org/v1/shop/test", id, store, async (url, options) => {
      const data = JSON.parse(options.body);
      const status = data.changes.name === "Conflict" ? 409 : 200;
      await call("POST", "/sync", access, data, status);
      if (lost) {
        lost = false;
        throw Error("lost reply");
      }
      return { ok: status === 200, status };
    });
  queue().edit("customers", 1, row, { name: "Changed" });
  await assert.rejects(queue().flush(access), /lost reply/);
  assert.ok((await queue().flush(access)).complete);
  const op = queue().edit("customers", 1, row, { name: "Conflict" });
  assert.deepEqual(await queue().flush(access), { blocked: op, status: 409 });
  assert.equal((await call("GET", "/data/customers/1", access)).name, "Changed");
  assert.equal(queue().pending().length, 1);
});

test("F-046/047 · resource gates, workflow dry run, retries and inbox", async (t) => {
  assert.equal(capacity(false, {}, 0, 100).state, "disabled");
  assert.equal(capacity(true, {}, 0, 0).state, "memory");
  assert.equal(capacity(true, { maxLoad: 1 }, 1e9, 5).state, "load");
  const { key, call, enable } = await fixture(t, { workflowInterval: 20, integrations: { scheduler: { minFreeMB: 0, maxLoad: 100000 } } });
  await enable(true);
  await call("POST", "/publish", key, draft);
  const flow = { name: "review", trigger: "INSERT", action: "require", required: "email", table: "customers", field: "name", value: "test", id: 1, retries: 1 };
  const add = () => call("POST", "/data/customers", key, { name: "test" });
  await add();
  const path = "/studio/workflows";
  assert.equal((await call("POST", path, key, flow)).step, "failed validation");
  await call("POST", path, key, { ...flow, approved: true });
  await call("POST", path, key, { ...flow, name: "alert", approved: true, action: "notify", message: "Review" });
  await add();
  let result;
  for (let i = 0; i < 50; i++) {
    result = await call("GET", path, key);
    if (result.history.length === 3) break;
    await new Promise((r) => setTimeout(r, 20));
  }
  assert.equal(result.inbox.length, 1);
  assert.equal(result.history.filter((r) => r.status === "failed validation").length, 2);
  await enable(false);
  await call("GET", path, key, undefined, 403);
});
