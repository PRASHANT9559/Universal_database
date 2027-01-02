import { Worker } from "node:worker_threads";
import { authenticate } from "./identity.js";
import { check, atomic } from "./store.js";

let live = 0;
async function run(job) {
  check(live < 4, 503, "Function capacity reached");
  const worker = new Worker(new URL("./runtime.js", import.meta.url), {
    workerData: job,
    env: {},
    execArgv: [],
    resourceLimits: { maxOldGenerationSizeMb: 48 },
  });
  live++;
  let timer;
  try {
    return await new Promise((resolve) => {
      timer = setTimeout(() => resolve({ status: "timeout" }), 3000);
      worker.once("message", resolve);
      worker.once("error", () => resolve({ status: "failed" }));
      worker.once("exit", () => resolve({ status: "failed" }));
    });
  } finally {
    clearTimeout(timer);
    await worker.terminate();
    live--;
  }
}

export function functions(app, adminKey, bindings) {
  async function access(req, manage = true) {
    await authenticate(req, adminKey);
    check(!manage || req.actor.role === "admin", 403, "Administrator required");
    check(/^[A-Za-z][A-Za-z0-9_-]{0,47}$/.test(req.params.name));
    return req.scope.db;
  }
  app.post("/functions/:name/deploy", { bodyLimit: 32768 }, async (req) => {
    const db = await access(req);
    const { source } = req.body ?? {};
    check(typeof source === "string" && source.length > 0);
    const result = await run({ source, compileOnly: true });
    check(result.status === "ok", 400, "Expected a synchronous JS function expression");
    const name = req.params.name;
    return atomic(db, () => {
      const version = db.prepare("SELECT coalesce(max(version),0)+1 AS n FROM functions WHERE name=?").get(name).n;
      db.prepare("UPDATE functions SET active=0 WHERE name=?").run(name);
      db.prepare("INSERT INTO functions VALUES(?,?,?,1)").run(name, version, source);
      return { name, version };
    });
  });
  app.post("/functions/:name/rollback", async (req) => {
    const db = await access(req);
    const name = req.params.name;
    const version = req.body?.version;
    check(Number.isSafeInteger(version));
    check(db.prepare("SELECT 1 FROM functions WHERE name=? AND version=?").get(name, version), 404, "Unknown version");
    db.prepare("UPDATE functions SET active=(version=?) WHERE name=?").run(version, name);
    return { name, version };
  });
  app.get("/functions/:name/logs", async (req) => {
    const db = await access(req);
    return db.prepare("SELECT version,status,duration_ms,at FROM invocations WHERE name=? ORDER BY rowid DESC LIMIT 100").all(req.params.name);
  });
  app.post("/functions/:name/invoke", { bodyLimit: 65536 }, async (req) => {
    const db = await access(req, false);
    const name = req.params.name;
    const fn = db.prepare("SELECT * FROM functions WHERE name=? AND active=1").get(name);
    check(fn, 404, "Unknown function");
    const start = Date.now();
    const secrets = Object.hasOwn(bindings(req.scope), name) ? bindings(req.scope)[name] : {};
    const result = await run({ source: fn.source, input: req.body ?? null, secrets });
    db.prepare("INSERT INTO invocations VALUES(?,?,?,?,?)").run(name, fn.version, result.status, Date.now() - start, start);
    check(result.status === "ok", result.status === "timeout" ? 504 : 422, "Function " + result.status);
    return { version: fn.version, result: result.output };
  });
}
