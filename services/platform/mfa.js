import { TOTP, Secret } from "otpauth";
import { atomic, check, hash, secret, equal } from "./store.js";
import { authenticate, passwordHash } from "./identity.js";

function verify(db, owner, row, token) {
  check(typeof token === "string" && /^\d{6}$/.test(token), 401, "Second factor required");
  const timestamp = Date.now();
  const delta = new TOTP({ secret: row.seed }).validate({ token, timestamp, window: 1 });
  const step = Math.floor(timestamp / 30000) + delta;
  check(delta !== null && step > row.last, 401, "Invalid or reused code");
  db.prepare("UPDATE factors SET last=? WHERE owner=?").run(step, owner);
}

export function secondFactor(db, owner, body) {
  const row = db.prepare("SELECT * FROM factors WHERE owner=? AND active=1").get(owner);
  if (!row) {
    check(body?.recovery === undefined, 401, "Invalid recovery code");
    return;
  }
  if (typeof body?.recovery === "string") {
    check(db.prepare("UPDATE factors SET recovery=NULL WHERE owner=? AND recovery=?").run(owner, hash(body.recovery)).changes, 401, "Invalid recovery code");
    db.prepare("DELETE FROM sessions WHERE owner=?").run(owner);
    db.prepare("DELETE FROM factors WHERE owner=?").run(owner);
    return;
  }
  verify(db, owner, row, body?.code);
}

export function mfa(app, key) {
  for (const action of ["start", "confirm"]) {
    app.post("/mfa/" + action, { config: { rateLimit: { max: 10, timeWindow: 60000 } } }, async (req) => {
      await authenticate(req, key);
      const { db, id } = req.scope;
      const owner = req.actor.id;
      check(req.actor.sid, 403, "Personal session required");
      if (action === "start") {
        const user = db.prepare("SELECT password FROM users WHERE id=?").get(owner);
        check(user?.password && equal(await passwordHash(req.body?.password, user.password.split(".")[0]), user.password), 401, "Confirm password");
        await authenticate(req, key);
      }
      return atomic(db, () => {
        const row = db.prepare("SELECT * FROM factors WHERE owner=?").get(owner);
        check(!row?.active, 409, "Already enrolled");
        if (action === "start") {
          const otp = new TOTP({ issuer: "Universal Database", label: id + "/" + owner, secret: new Secret({ size: 20 }) });
          db.prepare("INSERT OR REPLACE INTO factors VALUES(?,?,0,-1,NULL,unixepoch()+600)").run(owner, otp.secret.base32);
          return { uri: otp.toString() };
        }
        check(row && row.expires > Date.now() / 1000, 409, "Restart enrollment");
        verify(db, owner, row, req.body?.code);
        const recovery = secret();
        db.prepare("UPDATE factors SET active=1,recovery=? WHERE owner=?").run(hash(recovery), owner);
        db.prepare("DELETE FROM sessions WHERE owner=?").run(owner);
        return { recovery };
      });
    });
  }
}
