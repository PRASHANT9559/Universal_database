import { contract } from "./schema.js";
import { atomic, check } from "./store.js";
import { authenticate } from "./identity.js";

const types = new Map([
  ["varchar", "TEXT"],
  ["text", "TEXT"],
  ["date", "TEXT"],
  ["datetime", "TEXT"],
  ["integer", "INTEGER"],
  ["bigint", "INTEGER"],
  ["decimal", "REAL"],
  ["boolean", "INTEGER"],
]);
export function identifier(name) {
  check(typeof name === "string" && !["__proto__", "constructor", "prototype"].includes(name) && /^[a-zA-Z_][a-zA-Z0-9_]{0,62}$/.test(name), 400, "Expected an ASCII table or column identifier");
  return name;
}
export const quoted = (name) => '"' + identifier(name) + '"';
export const physical = (name) => quoted("data_" + identifier(name));

export function validate(tables) {
  check(Array.isArray(tables) && tables.length > 0 && tables.length <= 30);
  const names = new Set();
  for (const table of tables) {
    const name = identifier(table?.name);
    check(name.length <= 58 && !names.has(name.toLowerCase()));
    names.add(name.toLowerCase());
    check(Array.isArray(table.columns) && table.columns.length > 0 && table.columns.length <= 60);
    const seen = new Set();
    for (const col of table.columns) {
      const field = identifier(col?.name);
      check(!seen.has(field.toLowerCase()) && types.has(col.type));
      seen.add(field.toLowerCase());
      for (const flag of ["nullable", "unique", "primaryKey"]) check(typeof col[flag] === "boolean");
      if (col.reference) {
        const target = tables.find((t) => t?.name === col.reference.table);
        check(Array.isArray(target?.columns) && target.columns.some((c) => c?.name === col.reference.column && (c.primaryKey || c.unique) && c.type === col.type), 400, "Include all referenced tables and match unique columns");
      }
    }
    const pk = table.columns.filter((c) => c.primaryKey);
    check(pk.length === 1 && pk[0].type === "integer" && !pk[0].nullable, 400, "Each table needs one required integer primary key");
  }
}

export function publish(db, table) {
  const sqlName = physical(table.name);
  const pk = quoted(table.columns.find((c) => c.primaryKey).name);
  const fields = table.columns.map((c) => {
    const ref = c.reference;
    return quoted(c.name) + " " + types.get(c.type) + (c.primaryKey ? " PRIMARY KEY AUTOINCREMENT" : "") + (c.nullable ? "" : " NOT NULL") + (c.unique ? " UNIQUE" : "") + (ref ? " REFERENCES " + physical(ref.table) + "(" + quoted(ref.column) + ")" : "");
  });
  db.exec("CREATE TABLE " + sqlName + "(" + fields.join(",") + ") STRICT");
  db.prepare("INSERT INTO published VALUES(?,?)").run(table.name, JSON.stringify(table));
  // The table identifier is restricted to ASCII letters, digits and underscore.
  for (const action of ["INSERT", "UPDATE", "DELETE"]) {
    const row = action === "DELETE" ? "old" : "new";
    db.exec(`CREATE TRIGGER "change_${table.name}_${action}" AFTER ${action} ON ${sqlName}
      BEGIN
        INSERT INTO events(resource,action,record_id) VALUES('${table.name}','${action}',${row}.${pk});
      END`);
  }
}

export function published(db, name) {
  identifier(name);
  const record = db.prepare("SELECT definition FROM published WHERE name=?").get(name);
  check(record, 404, "Table not published");
  return JSON.parse(record.definition);
}

function fieldsOf(table, body) {
  check(body && typeof body === "object" && !Array.isArray(body));
  const fields = Object.keys(body);
  check(fields.length <= table.columns.length);
  const values = fields.map((name) => {
    const col = table.columns.find((c) => c.name === name);
    check(col && !col.primaryKey, 400, "Unknown or read-only field");
    const value = body[name];
    if (value === null && col.nullable) return null;
    if (col.type === "boolean") {
      check(typeof value === "boolean");
      return Number(value);
    }
    if (types.get(col.type) === "TEXT") check(typeof value === "string");
    else if (col.type === "decimal") check(Number.isFinite(value));
    else check(Number.isSafeInteger(value));
    return value;
  });
  return { fields: fields.map(quoted), values };
}

function number(input) {
  check(typeof input === "string" && /^\d+$/.test(input) && Number.isSafeInteger(Number(input)));
  return Number(input);
}

function rows(db, table, req) {
  const name = physical(table.name);
  const pk = quoted(table.columns.find((c) => c.primaryKey).name);
  const { id } = req.params;
  if (req.method === "GET" && id === undefined) {
    const after = number(req.query.after ?? "0");
    const limit = number(req.query.limit ?? "50");
    check(limit > 0 && limit <= 200);
    return db.prepare(`SELECT * FROM ${name} WHERE ${pk}>? ORDER BY ${pk} LIMIT ?`).all(after, limit);
  }
  const where = `WHERE ${pk}=?`;
  let row;
  if (req.method === "GET") row = db.prepare(`SELECT * FROM ${name} ${where}`).get(number(id));
  if (req.method === "DELETE") row = db.prepare(`DELETE FROM ${name} ${where} RETURNING *`).get(number(id));
  if (req.method === "PATCH" || req.method === "POST") {
    const { fields, values } = fieldsOf(table, req.body);
    if (req.method === "POST") {
      const insert = fields.length ? "(" + fields.join(",") + ") VALUES(" + fields.map(() => "?").join(",") + ")" : "DEFAULT VALUES";
      row = db.prepare(`INSERT INTO ${name} ${insert} RETURNING *`).get(...values);
    } else {
      check(fields.length);
      const update = fields.map((f) => f + "=?").join(",");
      row = db.prepare(`UPDATE ${name} SET ${update} ${where} RETURNING *`).get(...values, number(id));
    }
  }
  check(row, 404, "Row not found");
  return row;
}

export function tableRequest(req) {
  const table = published(req.scope.db, req.params.table);
  const result = rows(req.scope.db, table, req);
  for (const row of Array.isArray(result) ? result : [result]) {
    for (const col of table.columns) {
      if (col.type === "boolean" && row[col.name] !== null) row[col.name] = Boolean(row[col.name]);
    }
  }
  return result;
}

export function resources(app, adminKey, driverEnabled) {
  const enableData = () => check(driverEnabled("sqlite"), 403, "Enable sqlite in server driver settings");
  app.post("/publish", async (req) => {
    await authenticate(req, adminKey);
    check(req.actor.role === "admin", 403, "Administrator required");
    enableData();
    check(req.body?.dialect === "sqlite" && req.body.version === 1, 400, "Expected Project Studio SQLite export v1");
    const tables = req.body.tables;
    validate(tables);
    return atomic(req.scope.db, () => {
      for (const table of tables) {
        check(!req.scope.db.prepare("SELECT 1 FROM published WHERE name=? COLLATE NOCASE").get(table.name), 409, "Table already published");
        publish(req.scope.db, table);
      }
      return tables.map((t) => "/v1/" + req.scope.id + "/data/" + t.name);
    });
  });
  app.get("/tables", async (req) => {
    await authenticate(req, adminKey);
    return req.scope.db
      .prepare("SELECT definition FROM published ORDER BY name")
      .all()
      .map((r) => JSON.parse(r.definition));
  });
  app.get("/openapi.json", async (req) => {
    await authenticate(req, adminKey);
    const tables = req.scope.db.prepare("SELECT definition FROM published ORDER BY name").all();
    return contract(
      req.scope.id,
      tables.map((r) => JSON.parse(r.definition)),
    );
  });
  async function data(req) {
    await authenticate(req, adminKey, req.method !== "GET");
    enableData();
    return tableRequest(req);
  }
  app.route({ method: ["GET", "POST"], url: "/data/:table", handler: data });
  app.route({ method: ["GET", "PATCH", "DELETE"], url: "/data/:table/:id", handler: data });

  const streams = new Set();
  app.addHook("preClose", async () => {
    for (const stream of streams) stream.end();
  });
  app.get("/events/:table", async (req, reply) => {
    const { db } = req.scope;
    await authenticate(req, adminKey);
    enableData();
    const name = published(db, req.params.table).name;
    const cursor = req.headers["last-event-id"] ?? req.query.after;
    let after = cursor === undefined ? db.prepare("SELECT coalesce(max(seq),0) AS n FROM events").get().n : number(cursor);
    const query = db.prepare("SELECT * FROM events WHERE resource=? AND seq>? ORDER BY seq LIMIT 100");
    check(streams.size < 128, 503, "Stream limit reached");
    req.streaming = true;
    reply.hijack();
    const stream = reply.raw;
    streams.add(stream);
    stream.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", "X-Accel-Buffering": "no" });
    stream.write(": connected\n\n");
    let blocked = false;
    let running = false;
    let ticks = 0;
    stream.on("drain", () => {
      blocked = false;
    });
    const timer = setInterval(async () => {
      if (running || blocked || stream.destroyed) return;
      running = true;
      try {
        await authenticate(req, adminKey);
        enableData();
        if (++ticks % 15 === 0) blocked = !stream.write(": heartbeat\n\n");
        if (!blocked)
          for (const event of query.all(name, after)) {
            after = event.seq;
            blocked = !stream.write("id: " + after + "\ndata: " + JSON.stringify(event) + "\n\n");
            if (blocked) break;
          }
      } catch {
        stream.end();
      } finally {
        running = false;
      }
    }, 1000);
    stream.once("close", () => {
      clearInterval(timer);
      streams.delete(stream);
    });
  });
}

function objectName(name) {
  check(/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(name));
  return name;
}

export function storage(app, adminKey) {
  app.addContentTypeParser("application/octet-stream", { parseAs: "buffer" }, (_req, body, done) => done(null, body));
  app.get("/buckets", async (req) => {
    await authenticate(req, adminKey);
    check(req.actor.role === "admin", 403, "Administrator required");
    return req.scope.db
      .prepare(`SELECT b.name,b.public,count(o.name) AS files,coalesce(sum(length(o.data)),0) AS bytes
      FROM buckets b LEFT JOIN objects o ON o.bucket=b.name GROUP BY b.name ORDER BY b.name`)
      .all();
  });
  app.post("/buckets/:bucket", async (req) => {
    await authenticate(req, adminKey);
    check(req.actor.role === "admin", 403, "Administrator required");
    check(typeof req.body?.public === "boolean");
    req.scope.db.prepare("INSERT INTO buckets VALUES(?,?)").run(objectName(req.params.bucket), Number(req.body.public));
    return { created: true };
  });
  app.put("/files/:bucket/:name", { bodyLimit: 8 * 1024 * 1024 }, async (req) => {
    await authenticate(req, adminKey, true);
    check(req.actor.id, 403, "Use an application user session to upload");
    check(Buffer.isBuffer(req.body), 415, "Send application/octet-stream");
    req.scope.db.prepare("INSERT INTO objects VALUES(?,?,?,?)").run(objectName(req.params.bucket), objectName(req.params.name), req.actor.id, req.body);
    return { uploaded: true };
  });
  app.get("/files/:bucket/:name", async (req, reply) => {
    const { db } = req.scope;
    const { bucket, name } = req.params;
    const info = db.prepare("SELECT public FROM buckets WHERE name=?").get(bucket);
    check(info, 404, "Unknown bucket");
    if (!info.public) await authenticate(req, adminKey);
    const file = db.prepare("SELECT owner,data FROM objects WHERE bucket=? AND name=?").get(bucket, name);
    check(file && (info.public || req.actor.role === "admin" || file.owner === req.actor.id), 404, "File not found");
    return reply.type("application/octet-stream").header("Content-Disposition", "attachment").send(Buffer.from(file.data));
  });
  app.delete("/files/:bucket/:name", async (req) => {
    await authenticate(req, adminKey, true);
    const { bucket, name } = req.params;
    const result = req.scope.db.prepare("DELETE FROM objects WHERE bucket=? AND name=? AND (owner=? OR ?='admin')").run(bucket, name, req.actor.id ?? null, req.actor.role);
    check(result.changes, 404, "File not found");
    return { deleted: true };
  });
}
