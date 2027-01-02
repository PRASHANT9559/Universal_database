import { worker } from "./automation.js";
import { studio } from "./studio.js";
import { enterprise } from "./enterprise.js";
import { mfa } from "./mfa.js";
import { graph } from "./graph.js";
import { functions } from "./functions.js";
import { hooks, hookWorker } from "./hooks.js";
import { social, emailCodes, deliverEmail } from "./providers.js";
import Fastify from "fastify";
import rateLimit from "@fastify/rate-limit";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { homedir } from "node:os";
import { pathToFileURL } from "node:url";
import { check, equal, localSecret, workspaceStore } from "./store.js";
import { identity } from "./identity.js";
import { resources, storage } from "./resources.js";

const catalog = readFileSync(new URL("../../apps/desktop/src/types/generated/databaseTypes.ts", import.meta.url), "utf8");
const drivers = [...catalog.matchAll(/^\s*"([a-z0-9_-]+)",/gm)].map((match) => match[1]);
if (!drivers.includes("sqlite")) throw Error("Cannot load driver catalog");

export async function platform({ root, workflowInterval = 5000, idleMs = 300000, policyDir = join(root, "policy"), requestsPerMinute = 120, integrations, send = fetch, mail = deliverEmail, now = Date.now, dispatch = true }) {
  const app = Fastify({ logger: false, bodyLimit: 256 * 1024, requestTimeout: 30000, exposeHeadRoutes: false });
  const adminKey = localSecret(root, "admin-key");
  const workspaces = workspaceStore(root);
  const path = join(root, "integrations.json");
  const config = integrations ?? (existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {});
  const settings = (scope) => config[scope.id] ?? {};
  if (dispatch) hookWorker(app, workspaces, config, send);
  mkdirSync(policyDir, { recursive: true });
  const file = join(policyDir, "enabled");
  function setPolicy(allowed) {
    writeFileSync(file + ".tmp", allowed.join("\n") + "\n", { mode: 0o644 });
    renameSync(file + ".tmp", file);
  }
  if (!existsSync(file)) setPolicy([]);
  function policy() {
    const list = readFileSync(file, "utf8").split("\n").filter(Boolean);
    check(
      list.every((name) => drivers.includes(name)),
      503,
      "Invalid driver policy",
    );
    return list;
  }
  function operator(req) {
    check(equal(req.headers.authorization, "Bearer " + adminKey), 403, "Platform operator required");
  }
  await app.register(rateLimit, { max: requestsPerMinute, timeWindow: 60000 });
  app.decorateRequest("scope", null);
  app.decorateRequest("actor", null);
  app.addHook("onRequest", async (req, reply) => {
    reply.header("Cache-Control", "no-store").header("X-Content-Type-Options", "nosniff").header("Referrer-Policy", "no-referrer").header("Content-Security-Policy", "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    check(!req.headers.origin || req.headers.origin === "https://" + req.headers.host || req.headers.origin === "http://" + req.headers.host, 403, "Cross-origin access disabled");
  });
  app.setErrorHandler((err, req, reply) => {
    if (err.safe) return reply.code(err.statusCode).send({ error: err.message });
    if (err.code === "ERR_SQLITE_ERROR" && (err.errcode & 255) === 19) return reply.code(409).send({ error: "Constraint violation" });
    const status = err.statusCode >= 400 && err.statusCode < 500 ? err.statusCode : 500;
    reply.code(status).send({ error: status === 429 ? "Rate limited" : status === 500 ? "Internal error" : "Invalid request" });
  });
  app.setNotFoundHandler((_req, reply) => reply.code(404).send({ error: "Unknown endpoint" }));
  app.addHook("onClose", async () => workspaces.close());
  for (const [path, asset, type] of [
    ["/", "index.html", "text/html"],
    ["/oauth.js", "oauth.js", "text/javascript"],
    ["/admin.js", "admin.js", "text/javascript"],
    ["/style.css", "style.css", "text/css"],
  ]) {
    const text = readFileSync(new URL("./public/" + asset, import.meta.url), "utf8");
    app.get(path, async (_req, reply) => reply.type(type + "; charset=utf-8").send(text));
  }
  app.get("/health", async () => ({ ok: true }));
  app.get("/drivers", async (req) => {
    operator(req);
    return { drivers, enabled: policy() };
  });
  app.put("/drivers/:type", async (req) => {
    operator(req);
    const type = req.params.type;
    check(drivers.includes(type) && typeof req.body?.enabled === "boolean");
    const next = new Set(policy());
    if (req.body.enabled) next.add(type);
    else next.delete(type);
    setPolicy([...next]);
    return { enabled: [...next] };
  });
  app.get("/projects", async (req) => {
    operator(req);
    return workspaces.list();
  });
  app.put("/projects/:project/:environment", async (req) => {
    operator(req);
    return { id: workspaces.open(req.params.project, req.params.environment, true).id };
  });
  const ops = enterprise(app, root, workspaces, adminKey, policy, idleMs);
  worker(app, workspaces, () => policy().includes("sqlite"), config.scheduler, workflowInterval);
  app.register(
    async (scoped) => {
      scoped.addHook("onRequest", async (req, reply) => {
        req.scope = workspaces.open(req.params.project, req.params.environment);
        ops.bind(req, reply);
      });
      scoped.register(ops.routes, { prefix: "/ops" });
      mfa(scoped, adminKey);
      identity(scoped, adminKey);
      studio(scoped, adminKey, () => policy().includes("sqlite"), settings, send, config.scheduler);
      resources(scoped, adminKey, (type) => policy().includes(type));
      storage(scoped, adminKey);
      graph(scoped, adminKey, (type) => policy().includes(type));
      functions(scoped, adminKey, (scope) => settings(scope).functions ?? {});
      hooks(scoped, adminKey, (scope) => settings(scope).hooks ?? {});
      social(scoped, adminKey, settings, send);
      emailCodes(scoped, settings, mail, now);
    },
    { prefix: "/v1/:project/:environment" },
  );
  return app;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const root = resolve(process.env.UD_DATA || join(homedir(), ".universal-platform"));
  const app = await platform({ root, policyDir: process.env.UD_POLICY_DIR });
  const url = await app.listen({ host: process.env.UD_HOST || "127.0.0.1", port: 4226 });
  console.log("Platform listening at", url, "Operator key file:", join(root, "admin-key"));
}
