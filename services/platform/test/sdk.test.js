import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createProject } from "../../../apps/desktop/src/lib/projectStudio/projectStudio.ts";
import { fixture, password, base } from "./fixture.js";
import { UniversalClient } from "../sdk/javascript/client.js";

test("F-022–024 · real HTTP SDK clients and sample apps", { timeout: 90000 }, async (t) => {
  const { app, call, key, enable, invite } = await fixture(t);
  await enable(true);
  await call("POST", "/publish", key, { version: 1, ...createProject("blank") });
  const writer = await invite("writer");
  const reader = await invite("reader");
  const url = (await app.listen({ host: "127.0.0.1", port: 0 })) + base;
  const db = new UniversalClient(url);
  await db.login(reader.email, password);
  await assert.rejects(db.insert("items", { name: "test" }), { status: 403 });
  await db.logout();
  await db.login(writer.email, password);
  await db.refresh();
  const row = await db.insert("items", { name: "demo" });
  await db.update("items", row.id, { name: "changed" });
  assert.equal((await db.get("items", row.id)).name, "changed");
  assert.equal((await db.graphql("{list_items{name}}")).data.list_items[0].name, "changed");
  await db.remove("items", row.id);
  await db.logout();
  async function example(command, path, user) {
    const env = { ...process.env, UD_BASE: url, UD_EMAIL: user.email, UD_PASSWORD: password, PYTHONDONTWRITEBYTECODE: "1" };
    return (await promisify(execFile)(command, [path], { env, timeout: 20000 })).stdout;
  }
  assert.match(await example(process.execPath, "sdk/javascript/example.js", reader), /Items: 0/);
  assert.match(await example("python3", "sdk/python/example.py", writer), /Inserted/);
  assert.match(await example("python3", "sdk/python/example.py", reader), /denied/);
  if (process.env.DART) assert.match(await example(process.env.DART, "test/mobile.dart", writer), /Dart integration OK/);
  else t.diagnostic("Set DART to the Dart executable to include the mobile SDK check");
});
