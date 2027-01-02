import { DatabaseSync } from "node:sqlite";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { readdirSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export function check(condition, status = 400, message = "Invalid request") {
  if (!condition) throw Object.assign(new Error(message), { statusCode: status, safe: true });
}
export const secret = () => randomBytes(32).toString("base64url");
export const hash = (value) => createHash("sha256").update(value).digest("hex");
export function equal(a, b) {
  return typeof a === "string" && timingSafeEqual(Buffer.from(hash(a)), Buffer.from(hash(b)));
}

export function localSecret(directory, name) {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const path = join(directory, name);
  try {
    writeFileSync(path, secret() + "\n", { flag: "wx", mode: 0o600 });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  const value = readFileSync(path, "utf8").trim();
  check(value.length >= 32, 500, "Invalid secret file");
  return value;
}

// Synchronous transactions only. No await may interleave requests on this handle.
export function atomic(db, work) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

const schema = `
  PRAGMA journal_mode=WAL;
  PRAGMA foreign_keys=ON;
  PRAGMA busy_timeout=3000;
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, password TEXT,
    role TEXT NOT NULL CHECK(role IN ('reader','writer','admin')),
    status TEXT NOT NULL CHECK(status IN ('invited','pending','active','suspended'))
  ) STRICT;
  CREATE TABLE IF NOT EXISTS factors(owner TEXT PRIMARY KEY REFERENCES users,seed TEXT,active INTEGER,last INTEGER,recovery TEXT,expires INTEGER) STRICT;
  CREATE TABLE IF NOT EXISTS members(owner TEXT PRIMARY KEY REFERENCES users,team TEXT) STRICT;
  CREATE TABLE IF NOT EXISTS tickets (
    digest TEXT PRIMARY KEY, owner TEXT UNIQUE NOT NULL REFERENCES users, kind TEXT NOT NULL, expires INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users, refresh TEXT UNIQUE NOT NULL, expires INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS api_keys (
    id TEXT PRIMARY KEY, label TEXT NOT NULL, scope TEXT NOT NULL, digest TEXT UNIQUE NOT NULL, expires INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS buckets (name TEXT PRIMARY KEY, public INTEGER NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS objects (
    bucket TEXT REFERENCES buckets, name TEXT, owner TEXT NOT NULL REFERENCES users, data BLOB NOT NULL,
    PRIMARY KEY(bucket,name)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS published (name TEXT PRIMARY KEY, definition TEXT NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS views(name TEXT PRIMARY KEY, config TEXT NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS receipts(owner TEXT, op TEXT, digest TEXT, result TEXT, PRIMARY KEY(owner,op)) STRICT;
  CREATE TABLE IF NOT EXISTS workflows(name TEXT PRIMARY KEY, config TEXT, cursor INTEGER, attempts INTEGER DEFAULT 0) STRICT;
  CREATE TABLE IF NOT EXISTS runs(name TEXT, seq INTEGER, status TEXT, attempt INTEGER, at INTEGER) STRICT;
  CREATE TABLE IF NOT EXISTS inbox(name TEXT, seq INTEGER, message TEXT, PRIMARY KEY(name,seq)) STRICT;
  CREATE TABLE IF NOT EXISTS events (
    seq INTEGER PRIMARY KEY AUTOINCREMENT, resource TEXT NOT NULL, action TEXT NOT NULL, record_id INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS functions (
    name TEXT, version INTEGER, source TEXT NOT NULL, active INTEGER NOT NULL, PRIMARY KEY(name,version)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS invocations (
    name TEXT, version INTEGER, status TEXT, duration_ms INTEGER, at INTEGER
  ) STRICT;
  CREATE TABLE IF NOT EXISTS hooks (
    id TEXT PRIMARY KEY, resource TEXT NOT NULL REFERENCES published, action TEXT NOT NULL,
    destination TEXT NOT NULL, UNIQUE(resource,action,destination)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS deliveries (
    hook TEXT REFERENCES hooks ON DELETE CASCADE, seq INTEGER REFERENCES events,
    attempts INTEGER DEFAULT 0, next INTEGER DEFAULT 0, result TEXT DEFAULT 'pending', status INTEGER,
    PRIMARY KEY(hook,seq)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS pending_deliveries ON deliveries(result,next);
  CREATE TRIGGER IF NOT EXISTS enqueue_event AFTER INSERT ON events BEGIN
    INSERT INTO deliveries(hook,seq) SELECT id,NEW.seq FROM hooks
    WHERE resource=NEW.resource AND action=NEW.action;
  END;
  CREATE TABLE IF NOT EXISTS oauth_flows (
    state TEXT PRIMARY KEY, provider TEXT, binding TEXT, verifier TEXT, sid TEXT, expires INTEGER
  ) STRICT;
  CREATE TABLE IF NOT EXISTS identities (
    provider TEXT, subject TEXT, owner TEXT NOT NULL REFERENCES users, PRIMARY KEY(provider,subject), UNIQUE(provider,owner)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS mail_codes (
    owner TEXT REFERENCES users, purpose TEXT, digest TEXT, attempts INTEGER, issued INTEGER, PRIMARY KEY(owner,purpose)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS verified_email (owner TEXT PRIMARY KEY REFERENCES users, verified_at INTEGER) STRICT;
  CREATE INDEX IF NOT EXISTS event_cursor ON events(resource,seq);
`;

export function workspaceStore(root) {
  const scopes = new Map();
  function open(project, environment, create = false) {
    check(/^[a-z][a-z0-9-]{0,39}$/.test(project) && ["development", "test", "production"].includes(environment));
    const id = project + "/" + environment;
    if (!scopes.has(id)) {
      const directory = join(root, "workspaces", project, environment);
      if (create) mkdirSync(directory, { recursive: true, mode: 0o700 });
      const path = join(directory, "app.sqlite");
      const provisioned = existsSync(path);
      check(create || provisioned, 404, "Provision the environment first");
      check(!provisioned || existsSync(join(directory, "signing-key")), 503, "Missing signing key");
      const db = new DatabaseSync(path);
      try {
        db.exec(schema);
        const key = Buffer.from(localSecret(directory, "signing-key"));
        scopes.set(id, { db, id, key, active: 0, touched: Date.now() });
      } catch (error) {
        db.close();
        throw error;
      }
    }
    const scope = scopes.get(id);
    scope.touched = Date.now();
    return scope;
  }
  return {
    open,
    peek: (id) => scopes.get(id),
    metrics() {
      return Array.from(scopes.values(), ({ id, active, touched }) => ({ id, active, idleMs: active ? 0 : Date.now() - touched }));
    },
    release(id, age) {
      const scope = scopes.get(id);
      if (!scope || scope.active || Date.now() - scope.touched < age) return false;
      scope.db.close();
      scopes.delete(id);
      return true;
    },
    list() {
      const dir = join(root, "workspaces");
      if (!existsSync(dir)) return [];
      return readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && /^[a-z][a-z0-9-]{0,39}$/.test(entry.name))
        .flatMap(({ name }) => ["development", "test", "production"].filter((env) => existsSync(join(dir, name, env, "app.sqlite"))).map((env) => name + "/" + env))
        .sort();
    },
    close() {
      for (const scope of scopes.values()) scope.db.close();
    },
  };
}
