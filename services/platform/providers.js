import * as oauth from "oauth4webapi";
import nodemailer from "nodemailer";
import { createHmac, randomInt } from "node:crypto";
import { authenticate, emailOf, passwordHash, tokens } from "./identity.js";
import { atomic, check, equal, hash, secret } from "./store.js";

const providers = {
  google: { issuer: "https://accounts.google.com", authorization_endpoint: "https://accounts.google.com/o/oauth2/v2/auth", token_endpoint: "https://oauth2.googleapis.com/token", profile: "https://openidconnect.googleapis.com/v1/userinfo", scope: "openid" },
  github: { issuer: "https://github.com", authorization_endpoint: "https://github.com/login/oauth/authorize", token_endpoint: "https://github.com/login/oauth/access_token", profile: "https://api.github.com/user", scope: "read:user" },
};
const limits = { config: { rateLimit: { max: 10, timeWindow: 60000 } } };
function configuration(req, settings) {
  const name = req.params.provider;
  check(Object.hasOwn(providers, name), 404, "Unknown login provider");
  const conf = settings(req.scope).oauth?.[name];
  check(conf?.clientId && conf.secret && conf.origin, 503, "Login provider unavailable");
  const url = new URL(conf.origin);
  check(url.origin === conf.origin && (url.protocol === "https:" || ["localhost", "127.0.0.1"].includes(url.hostname)));
  const path = "/v1/" + req.scope.id + "/oauth/" + name + "/callback";
  return { provider: providers[name], name, client: { client_id: conf.clientId }, secret: conf.secret, callback: url.origin + path, cookie: "; Path=" + path + "; HttpOnly; SameSite=Lax" + (url.protocol === "https:" ? "; Secure" : "") };
}

export function social(app, adminKey, settings, send) {
  app.post("/oauth/:provider/start", limits, async (req, reply) => {
    const cfg = configuration(req, settings);
    let sid = null;
    if (req.body?.link === true) {
      await authenticate(req, adminKey);
      check(req.actor.sid, 403, "Link an active application user");
      sid = req.actor.sid;
    }
    const state = oauth.generateRandomState();
    const verifier = oauth.generateRandomCodeVerifier();
    const binding = secret();
    const url = new URL(cfg.provider.authorization_endpoint);
    url.search = new URLSearchParams({ response_type: "code", client_id: cfg.client.client_id, redirect_uri: cfg.callback, scope: cfg.provider.scope, state, code_challenge_method: "S256", code_challenge: await oauth.calculatePKCECodeChallenge(verifier) });
    const { db } = req.scope;
    db.prepare("DELETE FROM oauth_flows WHERE expires<=?").run(Date.now());
    db.prepare("INSERT INTO oauth_flows VALUES(?,?,?,?,?,?)").run(hash(state), cfg.name, hash(binding), verifier, sid, Date.now() + 300000);
    reply.header("set-cookie", "ud_oauth=" + binding + cfg.cookie + "; Max-Age=300");
    return { url: url.href };
  });

  app.get("/oauth/:provider/callback", limits, async (req, reply) => {
    const cfg = configuration(req, settings);
    const binding = req.headers.cookie?.match(/(?:^|; *)ud_oauth=([a-zA-Z0-9_-]+)/)?.[1];
    const params = new URL(req.raw.url, cfg.callback).searchParams;
    const state = params.get("state");
    check(binding && state && params.getAll("state").length === 1, 400, "Missing OAuth binding");
    const { db } = req.scope;
    const flow = db.prepare("DELETE FROM oauth_flows WHERE state=? AND provider=? AND binding=? AND expires>? RETURNING *").get(hash(state), cfg.name, hash(binding), Date.now());
    check(flow, 400, "Invalid or expired OAuth state");
    reply.header("set-cookie", "ud_oauth=" + cfg.cookie + "; Max-Age=0");
    const finish = (result) => {
      if (!req.headers.accept?.includes("text/html")) return result;
      const encoded = Buffer.from(JSON.stringify(result)).toString("base64");
      return reply.type("text/html; charset=utf-8").send(`<!doctype html><title>Universal Database</title>
        <p>Return to the application that started sign-in.</p>
        <script src="/oauth.js" data-result="${encoded}"></script>`);
    };
    if (params.has("error")) return finish({ cancelled: true });
    let subject;
    try {
      const verified = oauth.validateAuthResponse(cfg.provider, cfg.client, params, state);
      const response = await oauth.authorizationCodeGrantRequest(cfg.provider, cfg.client, oauth.ClientSecretPost(cfg.secret), verified, cfg.callback, flow.verifier, { signal: AbortSignal.timeout(8000), [oauth.customFetch]: send });
      const grant = await oauth.processAuthorizationCodeResponse(cfg.provider, cfg.client, response);
      const result = await send(cfg.provider.profile, { headers: { Authorization: "Bearer " + grant.access_token, "User-Agent": "Universal-Database" }, redirect: "error", signal: AbortSignal.timeout(8000) });
      if (!result.ok) throw Error();
      const profile = await result.json();
      subject = cfg.name === "google" ? profile.sub : Number.isSafeInteger(profile.id) ? String(profile.id) : null;
    } catch {
      check(false, 401, "OAuth provider rejected request");
    }
    check(typeof subject === "string" && subject.length > 0, 401, "Missing provider identity");
    if (flow.sid) {
      const session = db.prepare("SELECT owner FROM sessions JOIN users ON owner=users.id WHERE sessions.id=? AND expires>unixepoch() AND status='active'").get(flow.sid);
      check(session, 401, "Link session expired");
      db.prepare("INSERT INTO identities VALUES(?,?,?)").run(cfg.name, subject, session.owner);
      return finish({ linked: cfg.name });
    }
    // Never merge identities using a matching email address.
    const user = db.prepare("SELECT owner FROM identities WHERE provider=? AND subject=?").get(cfg.name, subject);
    check(user, 403, "Link this provider from your signed-in account first");
    const pair = await tokens(req.scope, user.owner);
    check(!db.prepare("SELECT 1 FROM factors WHERE owner=? AND active=1").get(user.owner), 403, "Use password and second factor");
    const result = db.prepare("INSERT INTO sessions SELECT ?,id,?,unixepoch()+604800 FROM users WHERE id=? AND status='active'").run(pair.sid, hash(pair.refresh), user.owner);
    check(result.changes, 401, "Account unavailable");
    return finish(pair);
  });
}

export async function deliverEmail(smtp, message) {
  check(smtp?.host && smtp.from, 503, "Configure SMTP first");
  const transport = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port ?? 465,
    secure: (smtp.port ?? 465) === 465,
    requireTLS: true,
    auth: smtp.auth,
    connectionTimeout: 8000,
    socketTimeout: 10000,
    disableUrlAccess: true,
    disableFileAccess: true,
  });
  await transport.sendMail({ from: smtp.from, to: { address: message.email, name: "" }, subject: message.subject, text: message.text });
}

export function emailCodes(app, settings, mail, now) {
  const digest = (scope, id, purpose, code) => createHmac("sha256", scope.key).update(["otp", id, purpose, code].join(":")).digest("hex");
  const accepted = { message: "If eligible, a code will be sent." };
  app.post("/otp/request", limits, async (req) => {
    const email = emailOf(req.body);
    check(/^[A-Za-z0-9_.+%-]+@[A-Za-z0-9.-]+$/.test(email));
    const { purpose } = req.body;
    check(["verify", "recover"].includes(purpose));
    const smtp = settings(req.scope).smtp;
    check(smtp?.host && smtp.from, 503, "Configure SMTP first");
    const { db } = req.scope;
    const user = db.prepare("SELECT id,status FROM users WHERE email=?").get(email);
    if (!user || !["pending", "active"].includes(user.status)) return accepted;
    if (purpose === "recover" && (user.status !== "active" || !db.prepare("SELECT 1 FROM verified_email WHERE owner=?").get(user.id))) return accepted;
    const previous = db.prepare("SELECT issued FROM mail_codes WHERE owner=? AND purpose=?").get(user.id, purpose);
    if (previous && previous.issued + 60000 > now()) return accepted;
    const code = String(randomInt(100000, 1000000));
    const signed = digest(req.scope, user.id, purpose, code);
    db.prepare("INSERT OR REPLACE INTO mail_codes VALUES(?,?,?,0,?)").run(user.id, purpose, signed, now());
    try {
      await mail(smtp, { email, subject: "Universal Database " + purpose + " · " + req.scope.id, text: "Your " + purpose + " code for " + req.scope.id + " is " + code + ". It expires in 10 minutes. Do not share it." });
    } catch {
      db.prepare("DELETE FROM mail_codes WHERE digest=?").run(signed);
      check(false, 503, "Email delivery unavailable");
    }
    return accepted;
  });
  app.post("/otp/confirm", limits, async (req) => {
    const email = emailOf(req.body);
    const { purpose, code } = req.body;
    check(["verify", "recover"].includes(purpose) && typeof code === "string" && /^[0-9]{6}$/.test(code));
    const password = purpose === "recover" ? await passwordHash(req.body.password) : null;
    const { db } = req.scope;
    const codeRow = db
      .prepare(`UPDATE mail_codes SET attempts=attempts+1 WHERE purpose=? AND attempts<5 AND issued>?
      AND owner=(SELECT id FROM users WHERE email=? AND status IN ('active','pending')) RETURNING *`)
      .get(purpose, now() - 600000, email);
    check(codeRow && equal(codeRow.digest, digest(req.scope, codeRow.owner, purpose, code)), 401, "Invalid or expired code");
    atomic(db, () => {
      const owner = codeRow.owner;
      db.prepare("DELETE FROM mail_codes WHERE owner=?").run(owner);
      if (purpose === "verify") {
        db.prepare("INSERT OR REPLACE INTO verified_email VALUES(?,?)").run(owner, now());
      } else {
        db.prepare("UPDATE users SET password=? WHERE id=?").run(password, owner);
        for (const table of ["sessions", "tickets", "identities"]) db.prepare("DELETE FROM " + table + " WHERE owner=?").run(owner);
      }
    });
    return { confirmed: true };
  });
}
