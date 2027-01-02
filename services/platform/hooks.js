import { createHmac, randomUUID } from "node:crypto";
import { authenticate } from "./identity.js";
import { check } from "./store.js";

function target(config, name) {
  const item = config?.[name];
  if (typeof item?.url !== "string" || typeof item.key !== "string" || item.key.length < 32) return;
  const url = URL.parse(item.url);
  if (url?.protocol === "https:" && !url.username && !url.password && !url.hash) return item;
}

export function hooks(app, adminKey, destinations) {
  const admin = async (req) => {
    await authenticate(req, adminKey);
    check(req.actor.role === "admin", 403, "Administrator required");
  };
  app.post("/hooks", async (req) => {
    await admin(req);
    const { table, action, destination } = req.body ?? {};
    check(typeof table === "string" && ["INSERT", "UPDATE", "DELETE"].includes(action));
    check(typeof destination === "string" && target(destinations(req.scope), destination), 400, "Configure an HTTPS destination first");
    const id = randomUUID();
    req.scope.db.prepare("INSERT INTO hooks VALUES(?,?,?,?)").run(id, table, action, destination);
    return { id };
  });
  app.get("/hooks", async (req) => {
    await admin(req);
    return req.scope.db.prepare("SELECT * FROM hooks").all();
  });
  app.delete("/hooks/:id", async (req) => {
    await admin(req);
    return { deleted: !!req.scope.db.prepare("DELETE FROM hooks WHERE id=?").run(req.params.id).changes };
  });
  app.get("/deliveries", async (req) => {
    await admin(req);
    return req.scope.db.prepare("SELECT * FROM deliveries ORDER BY seq DESC LIMIT 100").all();
  });
}

// Single instance. Send outside the write transaction. A crash before acknowledgement
// can repeat a delivery, so receivers deduplicate on the signed delivery ID.
export async function deliver(scope, destinations, send = fetch, now = Date.now()) {
  const { db, id } = scope;
  const pending = db
    .prepare(`SELECT d.hook,d.seq,d.attempts,h.destination,e.resource,e.action,e.record_id
    FROM deliveries d JOIN hooks h ON d.hook=h.id JOIN events e ON e.seq=d.seq
    WHERE result='pending' AND next<=? ORDER BY d.seq LIMIT 8`)
    .all(now);
  await Promise.all(
    pending.map(async (event) => {
      const receiver = target(destinations, event.destination);
      const body = JSON.stringify({ scope: id, delivery: event.hook + "." + event.seq, table: event.resource, action: event.action, id: event.record_id, sequence: event.seq });
      let status = 0;
      if (receiver)
        try {
          const signature = createHmac("sha256", receiver.key)
            .update(now + "." + body)
            .digest("hex");
          const response = await send(receiver.url, { method: "POST", body, redirect: "error", signal: AbortSignal.timeout(5000), headers: { "content-type": "application/json", "x-ud-time": String(now), "x-ud-signature": "sha256=" + signature } });
          status = response.status;
          await response.body?.cancel();
        } catch {
          /* Neither request secrets nor remote response bodies belong in history. */
        }
      const result = status >= 200 && status < 300 ? "delivered" : event.attempts >= 4 ? "failed" : "pending";
      db.prepare("UPDATE deliveries SET attempts=attempts+1,result=?,status=?,next=? WHERE hook=? AND seq=?").run(result, status, now + 1000 * 4 ** event.attempts, event.hook, event.seq);
    }),
  );
}

export function hookWorker(app, workspaces, config, send) {
  let active;
  const tick = async () => {
    for (const id of Object.keys(config)) {
      if (!config[id]?.hooks || !workspaces.list().includes(id)) continue;
      try {
        const scope = workspaces.open(...id.split("/"));
        scope.active++;
        try {
          await deliver(scope, config[id].hooks, send);
        } finally {
          scope.active--;
          scope.touched = Date.now();
        }
      } catch {
        console.warn("Webhook dispatch failed for", id);
      }
    }
  };
  const interval = setInterval(() => {
    if (!active)
      active = tick()
        .catch(() => console.warn("Unable to scan webhook queue"))
        .finally(() => {
          active = null;
        });
  }, 1000);
  interval.unref();
  app.addHook("preClose", async () => {
    clearInterval(interval);
    await active;
  });
}
