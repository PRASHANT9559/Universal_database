import { DatabaseSync } from "node:sqlite";
import { createHash, randomUUID } from "node:crypto";
import { closeSync, copyFileSync, mkdirSync, openSync, readSync, unlinkSync, existsSync } from "node:fs";
import { join } from "node:path";
import { check } from "./store.js";

function digest(path) {
  const hash = createHash("sha256"),
    chunk = Buffer.alloc(65536);
  const fd = openSync(path, "r");
  try {
    let n;
    while ((n = readSync(fd, chunk)) > 0) hash.update(chunk.subarray(0, n));
    return hash.digest("hex");
  } finally {
    closeSync(fd);
  }
}
const cursor = (db) => db.prepare("SELECT coalesce(max(seq),0) AS seq FROM events").get().seq;
function inspect(path, point) {
  if (digest(path) !== point.digest) throw Error("Checksum");
  const db = new DatabaseSync(path, { readOnly: true });
  try {
    if (db.prepare("PRAGMA integrity_check").get().integrity_check !== "ok" || db.prepare("PRAGMA foreign_key_check").get() || cursor(db) !== point.seq) throw Error("Integrity");
    return db
      .prepare("SELECT name FROM published")
      .all()
      .map(({ name }) => {
        check(/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name));
        return { name, rows: db.prepare('SELECT count(*) AS n FROM "data_' + name + '"').get().n };
      });
  } finally {
    db.close();
  }
}
export function recovery(api, root, control) {
  const dir = join(root, "recovery");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const path = (id) => join(dir, id + ".sqlite");
  control.exec(`
 CREATE TABLE IF NOT EXISTS points(id TEXT PRIMARY KEY,scope TEXT,at INTEGER,seq INTEGER,digest TEXT,kind TEXT);
 CREATE INDEX IF NOT EXISTS latest_point ON points(scope,kind,at);
 CREATE TABLE IF NOT EXISTS drills(scope TEXT,report TEXT);
 `);
  const latest = (scope, kind, at = Number.MAX_SAFE_INTEGER) => control.prepare("SELECT * FROM points WHERE scope=? AND kind=? AND at<=? ORDER BY at DESC,rowid DESC LIMIT 1").get(scope, kind, at);
  api.post("/snapshot", async (req) => {
    const kind = req.body?.kind;
    check(["backup", "replica"].includes(kind));
    const { db, id: scope } = req.scope;
    const point = { id: randomUUID(), scope, at: Date.now(), seq: cursor(db), kind };
    const file = path(point.id);
    try {
      db.prepare("VACUUM INTO ?").run(file);
      point.digest = digest(file);
      inspect(file, point);
      control.prepare("INSERT INTO points VALUES(?,?,?,?,?,?)").run(point.id, scope, point.at, point.seq, point.digest, kind);
      req.auditDetail = kind + " " + point.id;
      return point;
    } catch {
      if (existsSync(file)) unlinkSync(file);
      check(false, 503, "Snapshot creation or verification failed");
    }
  });
  api.get("/recovery", async (req) => {
    const { db, id } = req.scope;
    const replica = latest(id, "replica");
    if (replica) {
      replica.ageMs = Date.now() - replica.at;
      replica.lagEvents = cursor(db) - replica.seq;
      try {
        inspect(path(replica.id), replica);
        replica.health = "verified";
      } catch {
        replica.health = "missing or corrupt";
      }
    }
    return {
      replica,
      backups: control.prepare("SELECT id,at,seq FROM points WHERE scope=? AND kind='backup' ORDER BY at DESC LIMIT 50").all(id),
      drills: control
        .prepare("SELECT report FROM drills WHERE scope=? ORDER BY rowid DESC LIMIT 10")
        .all(id)
        .map((row) => JSON.parse(row.report)),
    };
  });
  api.post("/drill", async (req) => {
    const { kind, at = Date.now() } = req.body ?? {};
    check(["backup", "replica"].includes(kind) && Number.isSafeInteger(at));
    const { db, id } = req.scope;
    const point = latest(id, kind, at);
    check(point, 404, "No recovery point at or before requested time");
    const start = performance.now();
    const report = { kind, at: Date.now(), point: point.id, snapshotTime: point.at, missingEvents: cursor(db) - point.seq, copy: randomUUID(), failedStep: "copy" };
    const file = path(report.copy);
    try {
      copyFileSync(path(point.id), file);
      report.failedStep = "verify";
      report.tables = inspect(file, point);
      if (kind === "replica") {
        report.failedStep = "read failover";
        // Disconnect an isolated reader, then retry the same query on the standby.
        const primary = new DatabaseSync(file, { readOnly: true });
        const expected = cursor(primary);
        primary.close();
        const outage = performance.now();
        try {
          cursor(primary);
          throw Error("Expected disconnect");
        } catch (err) {
          if (err.code !== "ERR_INVALID_STATE") throw err;
        }
        const standby = new DatabaseSync(path(point.id), { readOnly: true });
        try {
          if (cursor(standby) !== expected) throw Error("Cursor mismatch");
        } finally {
          standby.close();
        }
        report.reconnectMs = performance.now() - outage;
      }
      report.failedStep = null;
    } catch {
      if (existsSync(file)) unlinkSync(file);
      report.copy = null;
    }
    report.durationMs = performance.now() - start;
    req.auditDetail = JSON.stringify({ point: report.point, failedStep: report.failedStep });
    control.prepare("INSERT INTO drills VALUES(?,?)").run(id, JSON.stringify(report));
    return report;
  });
}
