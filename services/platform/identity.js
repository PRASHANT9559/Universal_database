import { secondFactor } from "./mfa.js";
import { randomUUID, scrypt } from "node:crypto";
import { promisify } from "node:util";
import { SignJWT, jwtVerify } from "jose";
import { atomic, check, equal, hash, secret } from "./store.js";

const derive = promisify(scrypt);
const accessTTL = 900;
const sessionTTL = 7 * 86400;
const rate = { config: { rateLimit: { max: 15, timeWindow: 60000 } } };
const now = () => Math.floor(Date.now() / 1000);
const issuer = "universal-platform";
const roles = ["reader", "writer", "admin"];

export function emailOf(body) {
  const email = body?.email;
  check(typeof email === "string" && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
  return email.toLowerCase();
}

export async function passwordHash(password, salt = secret()) {
  check(typeof password === "string" && password.length >= 12 && password.length <= 256, 400, "Password must contain 12 to 256 characters");
  const bytes = await derive(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 });
  return salt + "." + bytes.toString("hex");
}

export async function tokens(scope, owner) {
  const sid = randomUUID();
  const refresh = secret();
  const issued = now();
  const access = await new SignJWT({ sid })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(issuer)
    .setAudience(scope.id)
    .setSubject(owner)
    .setIssuedAt(issued)
    .setExpirationTime(issued + accessTTL)
    .sign(scope.key);
  return { access, refresh, sid, expires_in: accessTTL };
}

function requireAdmin(req) {
  check(req.actor?.role === "admin", 403, "Administrator required");
}

export async function authenticate(req, adminKey, write = false) {
  const { db, key, id } = req.scope;
  const credential = req.headers.authorization?.match(/^Bearer ([^ ]+)$/)?.[1];
  check(credential, 401, "Sign in first");
  if (equal(credential, adminKey)) {
    req.actor = { role: "admin", id: null };
  } else if (credential.startsWith("ud_")) {
    check(!req.scope.rules().blockKeys, 403, "API keys disabled");
    req.actor = db.prepare("SELECT id AS keyId, scope AS role FROM api_keys WHERE digest=? AND expires>?").get(hash(credential), now());
  } else {
    let claims;
    try {
      claims = (
        await jwtVerify(credential, key, {
          algorithms: ["HS256"],
          audience: id,
          issuer,
          requiredClaims: ["exp", "sub", "sid"],
        })
      ).payload;
    } catch {
      check(false, 401, "Invalid or expired session");
    }
    req.actor = db
      .prepare(`SELECT users.id, role, sessions.id AS sid FROM sessions
      JOIN users ON users.id=sessions.owner WHERE sessions.id=? AND owner=? AND expires>? AND status='active'`)
      .get(claims.sid, claims.sub, now());
  }
  check(req.actor, 401, "Access revoked or expired");
  check(!write || ["writer", "admin"].includes(req.actor.role), 403, "Write access required");
}

export function identity(app, adminKey) {
  const admin = async (req) => {
    await authenticate(req, adminKey);
    requireAdmin(req);
  };
  app.post("/signup", rate, async (req) => {
    const email = emailOf(req.body);
    check(!req.scope.rules().blockSignup, 403, "Signup disabled");
    const password = await passwordHash(req.body.password);
    check(!req.scope.rules().blockSignup, 403, "Signup disabled");
    req.scope.db.prepare("INSERT OR IGNORE INTO users VALUES(?,?,?,'reader','pending')").run(randomUUID(), email, password);
    return { message: "An administrator must approve new accounts." };
  });

  app.post("/login", rate, async (req) => {
    const { db } = req.scope;
    const email = emailOf(req.body);
    const user = db.prepare("SELECT * FROM users WHERE email=?").get(email);
    const candidate = await passwordHash(req.body.password, user?.password?.split(".")[0]);
    check(user && equal(candidate, user.password), 401, "Invalid credentials");
    const pair = await tokens(req.scope, user.id);
    check(db.prepare("SELECT 1 FROM users WHERE id=? AND status='active' AND password=?").get(user.id, candidate), 401, "Account unavailable");
    secondFactor(db, user.id, req.body);
    req.actor = { id: user.id };
    db.prepare("DELETE FROM sessions WHERE expires<=?").run(now());
    const result = db
      .prepare(`INSERT INTO sessions SELECT ?,id,?,? FROM users
      WHERE id=? AND password=? AND status='active'`)
      .run(pair.sid, hash(pair.refresh), now() + sessionTTL, user.id, candidate);
    check(result.changes, 401, "Account unavailable");
    return pair;
  });

  app.post("/refresh", rate, async (req) => {
    check(typeof req.body?.refresh === "string");
    const { db } = req.scope;
    const digest = hash(req.body.refresh);
    const current = db.prepare("SELECT owner FROM sessions WHERE refresh=? AND expires>?").get(digest, now());
    check(current, 401, "Invalid refresh token");
    const pair = await tokens(req.scope, current.owner);
    // Rotation invalidates both the original refresh token and the old JWT session ID.
    const updated = db.prepare("UPDATE sessions SET id=?,refresh=? WHERE refresh=? AND expires>?").run(pair.sid, hash(pair.refresh), digest, now());
    check(updated.changes, 401, "Expired or reused token");
    return pair;
  });

  app.post("/logout", async (req) => {
    await authenticate(req, adminKey);
    check(req.actor.sid, 403, "User session required");
    req.scope.db.prepare("DELETE FROM sessions WHERE id=?").run(req.actor.sid);
    return { loggedOut: true };
  });

  app.get("/users", async (req) => {
    await admin(req);
    const q = req.query.q ?? "";
    check(typeof q === "string");
    return req.scope.db.prepare("SELECT id,email,role,status,EXISTS(SELECT 1 FROM verified_email WHERE owner=users.id) AS verified FROM users WHERE instr(email,?)>0 ORDER BY email LIMIT 200").all(q.toLowerCase());
  });

  app.post("/invite", async (req) => {
    await admin(req);
    const email = emailOf(req.body);
    const role = req.body.role ?? "reader";
    check(roles.includes(role));
    const { db } = req.scope;
    const team = req.body.team;
    if (team !== undefined) check(equal(req.headers.authorization, "Bearer " + adminKey) && typeof team === "string" && /^[a-z][a-z0-9-]{0,39}$/.test(team) && req.scope.rules().organization, 403, "Organization and operator required");
    const ticket = secret();
    const id = randomUUID();
    atomic(db, () => {
      db.prepare("INSERT INTO users VALUES(?,?,NULL,?,'invited')").run(id, email, role);
      if (team) db.prepare("INSERT INTO members VALUES(?,?)").run(id, team);
      db.prepare("INSERT INTO tickets VALUES(?,?,'invite',?)").run(hash(ticket), id, now() + 86400);
    });
    return { id, ticket };
  });

  app.patch("/users/:id", async (req) => {
    await admin(req);
    const { db } = req.scope;
    const id = req.params.id;
    const { role, status } = req.body ?? {};
    check(role !== undefined || status !== undefined);
    check(role === undefined || roles.includes(role));
    check(status === undefined || ["active", "suspended"].includes(status));
    return atomic(db, () => {
      const user = db.prepare("SELECT * FROM users WHERE id=?").get(id);
      check(user && user.id !== req.actor.id, 403, "Use a different administrator account");
      check(user.status !== "invited", 409, "Accept the invitation first");
      // A pending signup must not become admin without first approving its identity.
      check(user.status !== "pending" || role === undefined, 409, "Approve signup first");
      db.prepare("UPDATE users SET role=?,status=? WHERE id=?").run(role ?? user.role, status ?? user.status, id);
      db.prepare("DELETE FROM sessions WHERE owner=?").run(id);
      db.prepare("DELETE FROM tickets WHERE owner=?").run(id);
      db.prepare("DELETE FROM mail_codes WHERE owner=?").run(id);
      return { updated: true };
    });
  });

  app.post("/users/:id/ticket", async (req) => {
    await admin(req);
    const { db } = req.scope;
    const user = db.prepare("SELECT id,status FROM users WHERE id=?").get(req.params.id);
    check(user && ["active", "invited"].includes(user.status), 409, "Account unavailable");
    const ticket = secret();
    const kind = user.status === "invited" ? "invite" : "reset";
    db.prepare("INSERT OR REPLACE INTO tickets VALUES(?,?,?,?)").run(hash(ticket), user.id, kind, now() + 900);
    return { kind, ticket };
  });

  app.post("/redeem", rate, async (req) => {
    const { db } = req.scope;
    check(typeof req.body?.ticket === "string");
    const password = await passwordHash(req.body.password);
    return atomic(db, () => {
      const ticket = db.prepare("DELETE FROM tickets WHERE digest=? AND expires>? RETURNING *").get(hash(req.body.ticket), now());
      check(ticket, 401, "Invalid or expired ticket");
      db.prepare("UPDATE users SET password=?,status='active' WHERE id=? AND status=?").run(password, ticket.owner, ticket.kind === "invite" ? "invited" : "active");
      db.prepare("DELETE FROM sessions WHERE owner=?").run(ticket.owner);
      db.prepare("DELETE FROM mail_codes WHERE owner=?").run(ticket.owner);
      db.prepare("DELETE FROM identities WHERE owner=?").run(ticket.owner);
      return { updated: true };
    });
  });

  app.get("/keys", async (req) => {
    await admin(req);
    return req.scope.db.prepare("SELECT id,label,scope,expires FROM api_keys").all();
  });
  app.post("/keys", async (req) => {
    await admin(req);
    const { label, scope } = req.body ?? {};
    check(typeof label === "string" && label.trim().length && label.length <= 80 && ["reader", "writer"].includes(scope));
    const token = "ud_" + secret();
    const id = randomUUID();
    req.scope.db.prepare("INSERT INTO api_keys VALUES(?,?,?,?,?)").run(id, label, scope, hash(token), now() + 90 * 86400);
    return { id, token };
  });
  app.post("/keys/:id/rotate", async (req) => {
    await admin(req);
    const token = "ud_" + secret();
    check(req.scope.db.prepare("UPDATE api_keys SET digest=?,expires=? WHERE id=?").run(hash(token), now() + 90 * 86400, req.params.id).changes, 404, "Unknown key");
    return { token };
  });
  app.delete("/keys/:id", async (req) => {
    await admin(req);
    return { revoked: !!req.scope.db.prepare("DELETE FROM api_keys WHERE id=?").run(req.params.id).changes };
  });
}
