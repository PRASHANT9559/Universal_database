import { DatabaseSync } from "node:sqlite";
import { atomic, check, equal, hash } from "./store.js";
import { authenticate } from "./identity.js";
import { validate, publish, published, physical, quoted } from "./resources.js";
import { automation } from "./automation.js";

const slug = (s) => typeof s === "string" && /^[a-z][a-z0-9_]{0,39}$/.test(s);
const roles = ["reader", "writer", "admin"];
function viewSpec(table, spec) {
  check(slug(spec?.route) && roles.includes(spec.role));
  const fields = table.columns.map((c) => c.name);
  check(Array.isArray(spec.fields) && spec.fields.length > 0 && spec.fields.length <= fields.length && spec.fields.every((f) => fields.includes(f)) && new Set(spec.fields).size === spec.fields.length);
  check(!spec.filter || fields.includes(spec.filter));
  return { table: table.name, route: spec.route, fields: spec.fields, role: spec.role, filter: spec.filter || null };
}
function select(db, spec, value) {
  const filter = spec.filter;
  check(!filter || (typeof value === "string" && value.length <= 500), 400, "Supply ?value= for this route");
  return db.prepare("SELECT " + spec.fields.map(quoted).join(",") + " FROM " + physical(spec.table) + (filter ? " WHERE " + quoted(filter) + "=?" : "") + " ORDER BY rowid LIMIT 100").all(...(filter ? [value] : []));
}
function save(db, spec) {
  db.prepare("INSERT OR REPLACE INTO views VALUES(?,?)").run(spec.route, JSON.stringify(spec));
  return { path: "/views/" + spec.route, minimumRole: spec.role };
}
function template(description) {
  const names = /shop|store|order|dukan/i.test(description) ? ["customers", "orders"] : /school|student/i.test(description) ? ["classes", "students"] : ["projects", "tasks"];
  return names.map((name, i) => ({ name, columns: [{ name: "id", type: "integer", primaryKey: true }, { name: "name", type: "text" }, ...(i ? [{ name: "parent_id", type: "integer", reference: { table: names[0], column: "id" } }] : [])] }));
}
async function assistant(config, send, instruction, input) {
  if (!config) return null;
  check(typeof config.url === "string" && config.url.startsWith("https://") && config.model, 503, "Invalid AI settings");
  try {
    const response = await send(config.url, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(12000),
      headers: { "Content-Type": "application/json", ...(config.key ? { Authorization: "Bearer " + config.key } : {}) },
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: "system", content: instruction },
          { role: "user", content: JSON.stringify(input) },
        ],
        max_tokens: 1800,
      }),
    });
    if (!response.ok) throw Error();
    const answer = (await response.json()).choices[0].message.content;
    if (typeof answer !== "string" || answer.length > 20000) throw Error();
    return answer;
  } catch {
    check(false, 502, "AI provider unavailable or invalid response");
  }
}
function benchmark(db, table, field, value) {
  check(table.columns.some((c) => c.name === field) && typeof value === "string");
  const source = physical(table.name),
    col = quoted(field);
  const sql = "SELECT rowid FROM " + source + " WHERE " + col + "=? ORDER BY rowid LIMIT 100";
  function run() {
    const plan = db
      .prepare("EXPLAIN QUERY PLAN " + sql)
      .all(value)
      .map((r) => r.detail);
    const stmt = db.prepare(sql),
      start = performance.now();
    let rows;
    for (let i = 0; i < 5; i++) rows = stmt.all(value);
    return { plan, ms: performance.now() - start, rows };
  }
  const before = run();
  const index = "idx_" + hash(table.name + "." + field).slice(0, 20);
  const ddl = "CREATE INDEX IF NOT EXISTS " + quoted(index) + " ON " + source + "(" + col + ")";
  // Only benchmark on a separate bounded in-memory sample.
  return { before, run, ddl };
}
function compare(db, table, field, value) {
  const sample = new DatabaseSync(":memory:");
  try {
    const col = quoted(field),
      name = physical(table.name);
    check(table.columns.some((c) => c.name === field));
    const type = db.prepare("SELECT type FROM pragma_table_info(?) WHERE name=?").get("data_" + table.name, field)?.type;
    check(["TEXT", "INTEGER", "REAL"].includes(type));
    sample.exec("CREATE TABLE " + name + "(" + col + " " + type + ")");
    const insert = sample.prepare("INSERT INTO " + name + " VALUES(?)");
    let bytes = 0,
      count = 0;
    for (const row of db.prepare("SELECT " + col + " AS v FROM " + name + " LIMIT 5000").iterate()) {
      bytes += Buffer.byteLength(String(row.v));
      if (bytes > 4194304) break;
      insert.run(row.v);
      count++;
    }
    const { before, run, ddl } = benchmark(sample, table, field, value);
    sample.exec(ddl);
    const after = run();
    const match = JSON.stringify(before.rows) === JSON.stringify(after.rows);
    return { sampleRows: count, before: before.plan, after: after.plan, beforeMs: before.ms, afterMs: after.ms, match, ddl };
  } finally {
    sample.close();
  }
}
export function studio(app, key, enabled, settings, send, limits) {
  function provider(req) {
    if (!req.body?.ai) return null;
    const config = settings(req.scope).ai;
    check(config, 503, "Configure AI or turn off AI mode");
    return config;
  }
  const gate = (req) => {
    check(equal(req.headers.authorization, "Bearer " + key), 403, "Operator required");
    check(enabled(), 403, "Enable SQLite first");
  };
  const approve = (req) => check(req.body?.approved === true, 409, "Explicit approval required");
  app.post("/studio/plan", async (req) => {
    gate(req);
    const { description, role = "reader", auth = "session", ai = false } = req.body ?? {};
    check(typeof description === "string" && description.trim() && description.length <= 1000 && ["session", "bearer"].includes(auth));
    const answer = ai
      ? await assistant(
          settings(req.scope).ai,
          send,
          'Return only JSON {"tables":[{"name":"items","columns":[{"name":"id","type":"integer","primaryKey":true},{"name":"name","type":"text"}]}]}. Use lowercase ASCII identifiers. Each table needs one integer primary key. For relationships use integer fields with reference:{table,column}.',
          description,
        )
      : null;
    check(!ai || answer, 503, "Configure AI or select local templates");
    let tables;
    try {
      tables = answer ? JSON.parse(answer).tables : template(description);
    } catch {
      check(false, 422, "Invalid AI draft");
    }
    if (Array.isArray(tables))
      for (const table of tables)
        if (Array.isArray(table?.columns)) {
          table.columns = table.columns.map((c) => ({ nullable: false, primaryKey: false, unique: false, ...c }));
        }
    validate(tables);
    const first = tables[0];
    return { source: answer ? "provider" : "template", version: 1, dialect: "sqlite", tables, auth, view: viewSpec(first, { route: first.name, role, fields: first.columns.map((c) => c.name) }) };
  });
  app.post("/studio/build", async (req) => {
    gate(req);
    approve(req);
    check(req.params.environment !== "production", 403, "Use a test or development environment");
    const { tables, view, auth } = req.body;
    validate(tables);
    check(["session", "bearer"].includes(auth));
    const spec = { ...viewSpec(tables[0], view), auth };
    const db = req.scope.db;
    return atomic(db, () => {
      check(!db.prepare("SELECT 1 FROM views WHERE name=?").get(spec.route), 409, "Route exists");
      for (const t of tables) {
        check(!db.prepare("SELECT 1 FROM published WHERE name=? COLLATE NOCASE").get(t.name), 409, "Table exists");
        publish(db, t);
      }
      return { ...save(db, spec), sample: select(db, spec, "") };
    });
  });
  app.post("/studio/view", async (req) => {
    gate(req);
    const db = req.scope.db;
    const spec = viewSpec(published(db, req.body?.table), req.body);
    check(["session", "bearer"].includes(req.body.auth));
    spec.auth = req.body.auth;
    if (req.body.publish) {
      approve(req);
      return save(db, spec);
    }
    return { spec, preview: select(db, spec, req.body.value) };
  });
  app.get("/views/:route", async (req) => {
    await authenticate(req, key);
    check(enabled(), 403, "SQLite disabled");
    const db = req.scope.db,
      row = db.prepare("SELECT config FROM views WHERE name=?").get(req.params.route);
    check(row, 404, "Unknown route");
    const spec = JSON.parse(row.config);
    check(roles.indexOf(req.actor.role) >= roles.indexOf(spec.role) && !(spec.auth === "session" && req.actor.keyId), 403, "View access denied");
    return select(db, spec, req.query.value);
  });
  app.post("/studio/health", async (req) => {
    gate(req);
    const db = req.scope.db;
    const facts = { freePages: db.prepare("PRAGMA freelist_count").get().freelist_count, failedHooks: db.prepare("SELECT count(*) AS n FROM deliveries WHERE result='failed'").get().n, statistics: !!db.prepare("SELECT 1 FROM sqlite_master WHERE name='sqlite_stat1'").get() };
    if (req.body?.analyze) {
      approve(req);
      db.exec("ANALYZE");
      return { analyzed: true };
    }
    return {
      facts,
      advice:
        (await assistant(provider(req), send, "Explain these SQLite health metrics and propose safe manual fixes. Plain text only.", facts)) ??
        [facts.statistics ? "Statistics available" : "Run ANALYZE to collect planner statistics", facts.failedHooks ? "Review failed webhook destinations" : "No failed deliveries"].join(". "),
    };
  });
  app.post("/studio/optimize", async (req) => {
    gate(req);
    const db = req.scope.db,
      { table, field, value } = req.body ?? {};
    const definition = published(db, table);
    const column = definition.columns.find((c) => c.name === field);
    check(column && typeof value === "string");
    const indexed = column.primaryKey || db.prepare("SELECT 1 FROM pragma_index_list(?) AS idx JOIN pragma_index_info(idx.name) AS col WHERE idx.partial=0 AND col.seqno=0 AND col.name=?").get("data_" + table, field);
    if (indexed) {
      check(!req.body.apply, 409, "This column already has an index");
      return { alreadyIndexed: true, advice: "This lookup already has an index. No additional index is needed." };
    }
    const result = compare(db, definition, field, value);
    if (req.body.apply) {
      approve(req);
      check(result.match, 409, "Result mismatch");
      db.exec(result.ddl);
      return { indexed: true };
    }
    const advice = await assistant(provider(req), send, "Explain these SQLite query plans. Discuss index cost and read benefit. Plain text only.", result);
    return { ...result, advice: advice ?? "Compare SCAN and SEARCH. An index costs disk space and slows writes." };
  });
  automation(app, key, gate, enabled, limits);
}
