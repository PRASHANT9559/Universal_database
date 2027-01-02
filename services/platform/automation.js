import { freemem, loadavg, availableParallelism } from "node:os";
import { atomic, check, hash } from "./store.js";
import { authenticate } from "./identity.js";
import { published, tableRequest } from "./resources.js";

export function capacity(enabled, limits = {}, free = freemem(), load = loadavg()[0]) {
  const { minFreeMB = 128, maxLoad = availableParallelism() } = limits;
  check(Number.isFinite(minFreeMB) && minFreeMB >= 0 && Number.isFinite(maxLoad) && maxLoad >= 0);
  return { freeMB: Math.floor(free / 1048576), load, minFreeMB, maxLoad, state: !enabled ? "disabled" : free < minFreeMB * 1048576 ? "memory" : load > maxLoad ? "load" : "ready" };
}
function execute(db, flow, event, dry) {
  let row;
  try {
    row = tableRequest({ scope: { db }, method: "GET", params: { table: flow.table, id: String(event.record_id) } });
  } catch (e) {
    if (e.statusCode === 404) return "missing row";
    throw e;
  }
  if (flow.field && String(row[flow.field]) !== flow.value) return "skipped";
  if (flow.action === "require" && !String(row[flow.required] ?? "").trim()) return "failed validation";
  if (!dry && flow.action === "notify") db.prepare("INSERT INTO inbox VALUES(?,?,?)").run(flow.name, event.seq, flow.message + " #" + event.record_id);
  return "success";
}
function step(db, job) {
  const flow = JSON.parse(job.config);
  const event = db.prepare("SELECT * FROM events WHERE resource=? AND action=? AND seq>? ORDER BY seq LIMIT 1").get(flow.table, flow.trigger, job.cursor);
  if (!event) return;
  atomic(db, () => {
    const status = execute(db, flow, event, false);
    const retry = !["success", "skipped"].includes(status) && job.attempts < flow.retries;
    db.prepare("INSERT INTO runs VALUES(?,?,?,?,?)").run(flow.name, event.seq, status, job.attempts + 1, Date.now());
    db.prepare("UPDATE workflows SET cursor=?,attempts=? WHERE name=?").run(retry ? job.cursor : event.seq, retry ? job.attempts + 1 : 0, flow.name);
  });
}
export function worker(app, workspaces, enabled, limits, interval) {
  function tick() {
    if (capacity(enabled(), limits).state !== "ready") return;
    for (const { id } of workspaces.metrics()) {
      const { db } = workspaces.peek(id);
      for (const job of db.prepare("SELECT * FROM workflows").all()) step(db, job);
    }
  }
  const timer = setInterval(() => {
    try {
      tick();
    } catch {
      console.warn("Workflow scan failed");
    }
  }, interval);
  timer.unref();
  app.addHook("preClose", async () => clearInterval(timer));
}
export function automation(app, key, gate, enabled, limits) {
  app.post("/sync", async (req) => {
    await authenticate(req, key, true);
    check(enabled(), 403, "SQLite disabled");
    const owner = req.actor.id ?? req.actor.keyId;
    check(owner && owner === req.body?.owner, 403, "Use an application credential");
    const { op, table, id, base, changes } = req.body ?? {};
    check(typeof op === "string" && /^[a-zA-Z0-9_-]{12,80}$/.test(op) && typeof table === "string" && Number.isSafeInteger(id) && id > 0 && base && changes);
    const digest = hash(JSON.stringify(req.body));
    const { db } = req.scope;
    return atomic(db, () => {
      const old = db.prepare("SELECT * FROM receipts WHERE owner=? AND op=?").get(owner, op);
      if (old) {
        check(old.digest === digest, 409, "Operation ID reused");
        return JSON.parse(old.result);
      }
      const params = { table, id: String(id) };
      const row = tableRequest({ scope: req.scope, method: "GET", params });
      check(Object.keys(changes).length && Object.keys(changes).every((f) => Object.hasOwn(base, f) && Object.hasOwn(row, f) && row[f] === base[f]), 409, "Conflict: review the current row");
      const result = tableRequest({ scope: req.scope, method: "PATCH", params, body: changes });
      db.prepare("INSERT INTO receipts VALUES(?,?,?,?)").run(owner, op, digest, JSON.stringify(result));
      return result;
    });
  });
  app.post("/studio/workflows", async (req) => {
    gate(req);
    const flow = req.body ?? {},
      db = req.scope.db;
    const table = published(db, flow.table),
      has = (f) => table.columns.some((c) => c.name === f);
    check(typeof flow.name === "string" && /^[a-z][a-z0-9_]{0,39}$/.test(flow.name) && ["INSERT", "UPDATE"].includes(flow.trigger));
    check(!flow.field || (has(flow.field) && typeof flow.value === "string"));
    check(Number.isInteger(flow.retries) && flow.retries >= 0 && flow.retries <= 5);
    check(flow.action === "notify" ? typeof flow.message === "string" && flow.message.length > 0 && flow.message.length <= 200 : flow.action === "require" && has(flow.required));
    if (flow.approved !== true) {
      check(Number.isSafeInteger(flow.id) && flow.id > 0);
      return { step: execute(db, flow, { record_id: flow.id }, true) };
    }
    db.prepare("INSERT INTO workflows(name,config,cursor) VALUES(?,?,(SELECT coalesce(max(seq),0) FROM events))").run(flow.name, JSON.stringify(flow));
    return { saved: flow.name };
  });
  app.get("/studio/workflows", async (req) => {
    gate(req);
    const db = req.scope.db;
    return { schedule: capacity(enabled(), limits), flows: db.prepare("SELECT name,cursor,attempts FROM workflows").all(), history: db.prepare("SELECT * FROM runs ORDER BY rowid DESC LIMIT 100").all(), inbox: db.prepare("SELECT * FROM inbox ORDER BY rowid DESC LIMIT 100").all() };
  });
  app.delete("/studio/workflows/:name", async (req) => {
    gate(req);
    return { removed: !!req.scope.db.prepare("DELETE FROM workflows WHERE name=?").run(req.params.name).changes };
  });
}
