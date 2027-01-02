import { DatabaseSync } from "node:sqlite";
import { statfsSync } from "node:fs";
import { join } from "node:path";
import { freemem, totalmem, loadavg } from "node:os";
import { atomic, check, equal } from "./store.js";
import { recovery } from "./recovery.js";

export function enterprise(app, root, workspaces, key, policy, idleMs) {
  const control = new DatabaseSync(join(root, "control.sqlite"));
  control.exec(`
 CREATE TABLE IF NOT EXISTS audit(seq INTEGER PRIMARY KEY,at INTEGER,scope TEXT,actor TEXT,action TEXT,status INTEGER,detail TEXT);
 CREATE INDEX IF NOT EXISTS audit_scope ON audit(scope,seq);
 CREATE TABLE IF NOT EXISTS projects(project TEXT PRIMARY KEY,organization TEXT);
 CREATE TABLE IF NOT EXISTS rules(target TEXT PRIMARY KEY,blockSignup INTEGER,blockKeys INTEGER);
 `);
  const isOperator = (req) => equal(req.headers.authorization, "Bearer " + key);
  const projectOf = (id) => id.split("/")[0];
  function organization(project) {
    return control.prepare("SELECT organization FROM projects WHERE project=?").get(project)?.organization ?? null;
  }
  function effective(project, target, proposal) {
    const org = organization(project);
    const read = (name) => (name === target ? proposal : (control.prepare("SELECT * FROM rules WHERE target=?").get(name) ?? {}));
    const parent = org ? read("org/" + org) : {},
      local = read("project/" + project);
    return { organization: org, blockKeys: !!(parent.blockKeys || local.blockKeys), blockSignup: !!(parent.blockSignup || local.blockSignup) };
  }
  app.addHook("onResponse", async (req, reply) => {
    const path = req.routeOptions.url;
    if (!path || (!req.scope && !path.startsWith("/projects") && !path.startsWith("/drivers") && !path.startsWith("/monitor"))) return;
    const actor = isOperator(req) ? "operator" : (req.actor?.keyId ?? req.actor?.id ?? "anonymous");
    const scope = req.scope?.id ?? (req.params.project ? req.params.project + "/" + req.params.environment : "server");
    const detail = req.auditDetail ?? String(req.params.id ?? req.params.type ?? req.params.table ?? "").slice(0, 100);
    control.prepare("INSERT INTO audit(at,scope,actor,action,status,detail) VALUES(?,?,?,?,?,?)").run(Date.now(), scope, actor, req.method + " " + path, reply.statusCode, detail);
  });
  let lastSweep = null;
  function sweep(age) {
    const before = process.memoryUsage.rss();
    const closed = workspaces
      .metrics()
      .filter((row) => workspaces.release(row.id, age))
      .map((row) => row.id);
    return (lastSweep = { at: Date.now(), before, after: process.memoryUsage.rss(), closed });
  }
  app.get("/audit", async (req) => {
    check(isOperator(req), 403, "Operator required");
    const { q = "", before = Number.MAX_SAFE_INTEGER } = req.query;
    check(typeof q === "string" && Number.isSafeInteger(Number(before)));
    return control.prepare("SELECT * FROM audit WHERE seq<? AND instr(lower(scope||' '||actor||' '||action||' '||detail||' '||status),lower(?))>0 ORDER BY seq DESC LIMIT 200").all(Number(before), q);
  });
  const interval = setInterval(() => {
    try {
      sweep(policy().includes("sqlite") ? idleMs : 0);
    } catch {
      console.warn("Idle sweep failed");
    }
  }, 30000);
  interval.unref();
  app.addHook("onClose", async () => {
    clearInterval(interval);
    control.close();
  });
  for (const method of ["get", "post"])
    app[method]("/monitor", async (req) => {
      check(isOperator(req), 403, "Operator required");
      if (method === "post") sweep(idleMs);
      const disk = statfsSync(root);
      return {
        cpuMicroseconds: process.cpuUsage(),
        uptimeSeconds: process.uptime(),
        load: loadavg(),
        memory: process.memoryUsage(),
        hostBytes: { total: totalmem(), free: freemem() },
        diskBytes: { total: disk.blocks * disk.bsize, available: disk.bavail * disk.bsize },
        sqliteEnabled: policy().includes("sqlite"),
        sqlite: workspaces.metrics(),
        lastSweep,
      };
    });
  function bind(req, reply) {
    const scope = req.scope;
    scope.rules = () => effective(projectOf(scope.id));
    scope.active++;
    let done = false;
    const finish = () => {
      if (!done) {
        done = true;
        scope.active--;
        scope.touched = Date.now();
      }
    };
    reply.raw.once("finish", finish);
    reply.raw.once("close", () => {
      if (reply.raw.writableFinished || req.streaming) finish();
    });
    req.releaseScope = finish;
  }
  app.addHook("onResponse", async (req) => req.releaseScope?.());
  async function routes(api) {
    api.addHook("onRequest", async (req) => check(isOperator(req), 403, "Operator required"));
    api.get("/audit", async (req) => {
      const { q = "", before = Number.MAX_SAFE_INTEGER } = req.query;
      check(typeof q === "string" && Number.isSafeInteger(Number(before)));
      return control.prepare("SELECT * FROM audit WHERE scope=? AND seq<? AND instr(lower(actor||' '||action||' '||detail||' '||status),lower(?))>0 ORDER BY seq DESC LIMIT 200").all(req.scope.id, Number(before), q);
    });
    api.get("/team", async (req) => ({ ...req.scope.rules(), members: req.scope.db.prepare("SELECT owner,team,email,status,role FROM members JOIN users ON users.id=owner").all() }));
    api.put("/organization", async (req) => {
      const name = req.body?.organization;
      check(typeof name === "string" && /^[a-z][a-z0-9-]{0,39}$/.test(name));
      req.auditDetail = name;
      control.prepare("INSERT OR REPLACE INTO projects VALUES(?,?)").run(req.params.project, name);
      return req.scope.rules();
    });
    api.delete("/members/:id", async (req) => {
      const { db } = req.scope,
        id = req.params.id;
      return atomic(db, () => {
        check(db.prepare("DELETE FROM members WHERE owner=?").run(id).changes, 404, "Unknown member");
        db.prepare("UPDATE users SET status='suspended',role='reader',password=NULL WHERE id=?").run(id);
        for (const table of ["sessions", "tickets", "identities", "mail_codes", "factors"]) db.prepare("DELETE FROM " + table + " WHERE owner=?").run(id);
        return { revoked: true };
      });
    });
    for (const action of ["preview", "apply"])
      api.post("/policy/" + action, async (req) => {
        const { level, blockSignup, blockKeys } = req.body ?? {};
        check(["org", "project"].includes(level) && typeof blockKeys === "boolean" && typeof blockSignup === "boolean");
        const project = req.params.project;
        const name = level === "org" ? organization(project) : project;
        check(name, 409, "Assign organization first");
        const target = level + "/" + name;
        const result = effective(project, target, req.body);
        req.auditDetail = JSON.stringify({ target, blockSignup, blockKeys, result });
        if (action === "apply") control.prepare("INSERT OR REPLACE INTO rules VALUES(?,?,?)").run(target, +blockSignup, +blockKeys);
        return result;
      });
    recovery(api, root, control);
  }
  return { bind, routes };
}
