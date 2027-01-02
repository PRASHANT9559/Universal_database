import test from "node:test";
import assert from "node:assert/strict";
import { URI } from "otpauth";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { fixture, draft, password } from "./fixture.js";

test("F-029/030 · operator audit, team invite and revocation", async (t) => {
  const { key, call } = await fixture(t);
  await call("PUT", "/ops/organization", key, { organization: "north" });
  const email = "staff@example.org";
  const { id, ticket } = await call("POST", "/invite", key, { email, team: "sales" });
  await call("POST", "/redeem", null, { ticket, password });
  const { access, refresh } = await call("POST", "/login", null, { email, password });
  await call("GET", "/ops/team", access, undefined, 403);
  assert.equal((await call("GET", "/ops/team", key)).members[0].owner, id);
  await call("DELETE", "/ops/members/" + id, key);
  await call("POST", "/refresh", null, { refresh }, 401);
  await call("GET", "/tables", access, undefined, 401);
  const audit = await call("GET", "/ops/audit?q=members", key);
  assert.equal(audit[0].detail, id);
  assert.equal(audit[0].actor, "operator");
  assert.ok(!JSON.stringify(await call("GET", "/ops/audit", key)).includes(ticket));
});

test("F-031 · enrollment, session invalidation, replay and recovery", async (t) => {
  const { call, invite } = await fixture(t);
  const { access, email } = await invite("reader");
  const otp = URI.parse((await call("POST", "/mfa/start", access, { password })).uri);
  const code = otp.generate();
  const { recovery } = await call("POST", "/mfa/confirm", access, { code });
  await call("GET", "/tables", access, undefined, 401);
  await call("POST", "/login", null, { email, password }, 401);
  await call("POST", "/login", null, { email, password, code }, 401);
  const token = otp.generate({ timestamp: Date.now() + 30000 });
  const pair = await call("POST", "/login", null, { email, password, code: token });
  await call("POST", "/login", null, { email, password, code: token }, 401);
  await call("POST", "/login", null, { email, password, recovery });
  await call("POST", "/login", null, { email, password, recovery }, 401);
  await call("GET", "/tables", pair.access, undefined, 401);
});

test("F-032/033/034/037 · isolated snapshots, event gap, read reconnect, corrupt copy", async (t) => {
  const { key, call, enable, root } = await fixture(t);
  await enable(true);
  await call("POST", "/publish", key, draft);
  const add = (name) => call("POST", "/data/customers", key, { name });
  await add("First");
  const backup = await call("POST", "/ops/snapshot", key, { kind: "backup" });
  await call("POST", "/ops/snapshot", key, { kind: "replica" });
  await add("Second");
  await call("POST", "/ops/snapshot", key, { kind: "backup" });
  const restore = await call("POST", "/ops/drill", key, { kind: "backup", at: backup.at });
  assert.equal(restore.failedStep, null);
  assert.equal(restore.tables.find((x) => x.name === "customers").rows, 1);
  assert.equal(restore.missingEvents, 1);
  assert.equal((await call("GET", "/data/customers", key)).length, 2);
  const { replica } = await call("GET", "/ops/recovery", key);
  assert.equal(replica.lagEvents, 1);
  const drill = await call("POST", "/ops/drill", key, { kind: "replica" });
  assert.equal(drill.failedStep, null);
  assert.ok(drill.reconnectMs >= 0);
  writeFileSync(join(root, "recovery", replica.id + ".sqlite"), "broken");
  assert.equal((await call("GET", "/ops/recovery", key)).replica.health, "missing or corrupt");
  assert.equal((await call("POST", "/ops/drill", key, { kind: "replica" })).failedStep, "verify");
});

test("F-035/036 · idle cleanup protects an in-flight request", async (t) => {
  const { key, send, call, app } = await fixture(t, { idleMs: 0 });
  const monitor = () => send("POST", "/monitor", key);
  await send("GET", "/monitor", null, undefined, 403);
  const request = app.inject({ method: "POST", url: "/v1/shop/test/signup", payload: { email: "wait@example.org", password } });
  const pending = request.then((r) => r.statusCode);
  for (let i = 0; i < 50; i++) {
    const state = await send("GET", "/monitor", key);
    if (state.sqlite[0]?.active) {
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 1));
  }
  assert.ok((await monitor()).sqlite[0]?.active);
  await pending;
  const state = await monitor();
  assert.deepEqual(state.lastSweep.closed, ["shop/test"]);
  assert.ok(state.lastSweep.before && state.lastSweep.after && state.diskBytes.available);
  await call("GET", "/users", key);
});

test("F-038 · deny wins across project and org, preview has no side effects", async (t) => {
  const { call, key, enable, restart } = await fixture(t);
  await enable(true);
  await call("PUT", "/ops/organization", key, { organization: "north" });
  const { token } = await call("POST", "/keys", key, { label: "demo", scope: "reader" });
  const rules = { level: "org", blockKeys: true, blockSignup: true };
  await call("POST", "/ops/policy/preview", key, rules);
  await call("GET", "/tables", token);
  await call("POST", "/ops/policy/apply", key, rules);
  const result = await call("POST", "/ops/policy/apply", key, { level: "project", blockKeys: false, blockSignup: false });
  assert.ok(result.blockKeys);
  await restart();
  await call("GET", "/tables", token, undefined, 403);
  await call("POST", "/signup", null, { email: "test@example.org", password }, 403);
});

test("F-038 · an organization named null cannot govern an unassigned project", async (t) => {
  const { key, call, send } = await fixture(t);
  await call("PUT", "/ops/organization", key, { organization: "null" });
  await call("POST", "/ops/policy/apply", key, { level: "org", blockSignup: true, blockKeys: true });
  await send("PUT", "/projects/other/test", key);
  const other = await send("GET", "/v1/other/test/ops/team", key);
  assert.equal(other.organization, null);
  assert.equal(other.blockKeys, false);
});
