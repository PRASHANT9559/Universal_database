import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { backendOrigin } from "./install-mode.mjs";

test("remote clients require HTTPS or loopback and never accept embedded credentials", () => {
  assert.equal(backendOrigin("https://db.example.org/"), "https://db.example.org");
  assert.equal(backendOrigin("http://127.0.0.1:4224"), "http://127.0.0.1:4224");
  for (const url of ["http://db.example.org", "https://u:p@host", "https://host/path",
    "https://host/?token=x", "file:///tmp", "http://localhost:4225"]) {
    assert.throws(() => backendOrigin(url));
  }
});

test("invalid choices and missing passwords stop before installation", () => {
  for (const [choice, expected] of [["0", /Choose desktop/], ["2", /DBX_PASSWORD/], ["3", /DBX_PASSWORD/]]) {
    const result = spawnSync(process.execPath, [fileURLToPath(new URL("./install-mode.mjs", import.meta.url)), choice], {
      encoding: "utf8", env: { ...process.env, DBX_PASSWORD: "" },
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, expected);
  }
});
