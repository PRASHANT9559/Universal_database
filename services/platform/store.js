import { DatabaseSync } from "node:sqlite";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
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
  CREATE TABLE IF NOT EXISTS events (
    seq INTEGER PRIMARY KEY AUTOINCREMENT, resource TEXT NOT NULL, action TEXT NOT NULL, record_id INTEGER NOT NULL
  ) STRICT;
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
        scopes.set(id, { db, id, key });
      } catch (error) {
        db.close();
        throw error;
      }
    }
    return scopes.get(id);
  }
  return {
    open,
    close() {
      for (const scope of scopes.values()) scope.db.close();
    },
  };
}
