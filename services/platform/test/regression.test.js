import test from "node:test";
import assert from "node:assert/strict";
import { offlineQueue } from "../sdk/offline/queue.mjs";
import { fixture, draft } from "./fixture.js";

test("Offline edits preserve order across reloads and equal timestamps", (t) => {
  t.mock.method(Date, "now", () => 100);
  const map = new Map();
  const store = {
    get length() {
      return map.size;
    },
    key: (i) => [...map.keys()].reverse()[i],
    getItem: (k) => map.get(k),
    setItem: (k, v) => map.set(k, v),
  };
  const queue = () => offlineQueue("https://example.org/v1/shop/test", "staff", store);
  const edit = (name) => queue().edit("customers", 1, { name: "old" }, { name });
  const a = edit("one"),
    b = edit("two");
  assert.deepEqual(
    queue()
      .pending()
      .map((x) => x.op),
    [a, b],
  );
});
test("Explicit AI requests report missing provider consistently", async (t) => {
  const { call, key, enable } = await fixture(t);
  await enable(true);
  await call("POST", "/studio/health", key, { ai: true }, 503);
  await call("POST", "/publish", key, draft);
  await call("POST", "/studio/optimize", key, { table: "customers", field: "name", value: "foo", ai: true }, 503);
});
test("Empty Studio form returns a validation error", async (t) => {
  const { call, key, enable } = await fixture(t);
  await enable(true);
  for (const path of ["view", "workflows", "optimize"]) await call("POST", "/studio/" + path, key, {}, 400);
});
test("Advisor skips redundant primary and unique column indexes", async (t) => {
  const { call, key, enable } = await fixture(t);
  await enable(true);
  await call("POST", "/publish", key, draft);
  for (const field of ["id", "email"]) {
    const query = { table: "customers", field, value: "1" };
    assert.equal((await call("POST", "/studio/optimize", key, query)).alreadyIndexed, true);
    await call("POST", "/studio/optimize", key, { ...query, apply: true, approved: true }, 409);
  }
});
