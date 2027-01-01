/** Offline schema and read-only prepared-query planner. Never connects to a database. */
export type ProjectDialect = "sqlite" | "postgresql" | "mysql";
export type ProjectColumnType = "integer" | "bigint" | "varchar" | "text" | "decimal" | "boolean" | "date" | "datetime";
export interface ProjectReference { table: string; column: string }
export interface ProjectColumn {
  name: string;
  type: ProjectColumnType;
  primaryKey: boolean;
  nullable: boolean;
  unique: boolean;
  reference?: ProjectReference;
}
export interface ProjectTable { name: string; columns: ProjectColumn[] }
export interface DatabaseProject {
  name: string;
  dialect: ProjectDialect;
  tables: ProjectTable[];
}
export type ProjectTemplateId = "blank" | "gym" | "school" | "shop";
export const PROJECT_COLUMN_TYPES: readonly ProjectColumnType[] = ["integer", "bigint", "varchar", "text", "decimal", "boolean", "date", "datetime"];
export const PROJECT_DIALECTS: readonly ProjectDialect[] = ["sqlite", "postgresql", "mysql"];
export const PROJECT_TEMPLATES: readonly ProjectTemplateId[] = ["blank", "gym", "school", "shop"];
const identifierPattern = /^[A-Za-z_][A-Za-z0-9_]{0,62}$/;
const MAX_TABLES = 30;
const MAX_COLUMNS = 60;
function column(name: string, type: ProjectColumnType, options: Partial<Omit<ProjectColumn, "name" | "type">> = {}): ProjectColumn {
  return { name, type, primaryKey: false, nullable: false, unique: false, ...options };
}
function id(): ProjectColumn { return column("id", "integer", { primaryKey: true }); }
function fk(name: string, table: string): ProjectColumn { return column(name, "integer", { reference: { table, column: "id" } }); }
function table(name: string, columns: ProjectColumn[]): ProjectTable { return { name, columns: [id(), ...columns] }; }

export function createProject(template: ProjectTemplateId, dialect: ProjectDialect = "sqlite"): DatabaseProject {
  const templates: Record<ProjectTemplateId, () => ProjectTable[]> = {
    blank: () => [table("items", [column("name", "varchar")])],
    gym: () => [
      table("members", [column("full_name", "varchar"), column("phone", "varchar", { nullable: true }), column("joined_on", "date")]),
      table("plans", [column("name", "varchar", { unique: true }), column("monthly_fee", "decimal")]),
      table("memberships", [fk("member_id", "members"), fk("plan_id", "plans"), column("starts_on", "date"), column("ends_on", "date")]),
      table("payments", [fk("membership_id", "memberships"), column("amount", "decimal"), column("paid_on", "date")]),
    ],
    school: () => [
      table("students", [column("full_name", "varchar"), column("admission_no", "varchar", { unique: true })]),
      table("classes", [column("name", "varchar"), column("section", "varchar")]),
      table("enrollments", [fk("student_id", "students"), fk("class_id", "classes"), column("enrolled_on", "date")]),
      table("attendance", [fk("enrollment_id", "enrollments"), column("day", "date"), column("present", "boolean")]),
    ],
    shop: () => [
      table("customers", [column("name", "varchar"), column("email", "varchar", { nullable: true })]),
      table("products", [column("sku", "varchar", { unique: true }), column("name", "varchar"), column("unit_price", "decimal")]),
      table("orders", [fk("customer_id", "customers"), column("ordered_at", "datetime")]),
      table("order_items", [fk("order_id", "orders"), fk("product_id", "products"), column("quantity", "integer"), column("unit_price", "decimal")]),
    ],
  };
  if (!PROJECT_TEMPLATES.includes(template) || !PROJECT_DIALECTS.includes(dialect)) throw new Error("Unsupported project template or dialect.");
  return { name: template === "blank" ? "New project" : template === "gym" ? "Gym management" : template === "school" ? "School management" : "Shop inventory", dialect, tables: templates[template]() };
}
export function newProjectTable(name: string): ProjectTable { return table(name, []); }
export function newProjectColumn(name: string): ProjectColumn { return column(name, "varchar", { nullable: true }); }
export function validIdentifier(name: string): boolean { return identifierPattern.test(name); }
function quote(name: string, dialect: ProjectDialect): string {
  if (!validIdentifier(name)) throw new Error("Invalid SQL identifier.");
  const marker = dialect === "mysql" ? String.fromCharCode(96) : '"';
  return marker + name + marker;
}
function sqlType(type: ProjectColumnType, dialect: ProjectDialect): string {
  const types: Record<ProjectColumnType, string> = {
    integer: "INTEGER", bigint: "BIGINT", varchar: "VARCHAR(255)", text: "TEXT", decimal: "DECIMAL(12,2)",
    boolean: dialect === "sqlite" ? "INTEGER" : "BOOLEAN", date: dialect === "sqlite" ? "TEXT" : "DATE",
    datetime: dialect === "sqlite" ? "TEXT" : dialect === "postgresql" ? "TIMESTAMP" : "DATETIME",
  };
  return types[type];
}
function dependencies(project: DatabaseProject): ProjectTable[] {
  const byName = new Map(project.tables.map((t) => [t.name, t]));
  const visited = new Set<string>(); const visiting = new Set<string>(); const result: ProjectTable[] = [];
  function visit(t: ProjectTable) {
    if (visited.has(t.name)) return;
    if (visiting.has(t.name)) throw new Error("Circular foreign-key dependency: " + t.name);
    visiting.add(t.name);
    for (const c of t.columns) {
      const target = c.reference ? byName.get(c.reference.table) : undefined;
      if (target && target !== t) visit(target);
    }
    visiting.delete(t.name); visited.add(t.name); result.push(t);
  }
  for (const t of project.tables) visit(t);
  return result;
}
export function validateProject(project: DatabaseProject): string[] {
  const errors: string[] = [];
  if (!project.name.trim() || project.name.length > 100) errors.push("Project name must contain 1–100 characters.");
  if (!PROJECT_DIALECTS.includes(project.dialect)) errors.push("Unsupported database engine.");
  if (project.tables.length < 1 || project.tables.length > MAX_TABLES) errors.push("A project must have 1–30 tables.");
  const names = new Set<string>();
  for (const t of project.tables) {
    if (!validIdentifier(t.name)) errors.push("Invalid table name: " + t.name);
    const normalized = t.name.toLowerCase();
    if (names.has(normalized)) errors.push("Duplicate table: " + t.name);
    names.add(normalized);
    if (t.columns.length < 1 || t.columns.length > MAX_COLUMNS) errors.push(t.name + ": use 1–60 columns.");
    if (t.columns.filter((c) => c.primaryKey).length !== 1) errors.push(t.name + ": exactly one primary key is required.");
    const columns = new Set<string>();
    for (const c of t.columns) {
      const label = t.name + "." + c.name;
      if (!validIdentifier(c.name)) errors.push("Invalid column name: " + label);
      if (columns.has(c.name.toLowerCase())) errors.push("Duplicate column: " + label);
      columns.add(c.name.toLowerCase());
      if (!PROJECT_COLUMN_TYPES.includes(c.type)) errors.push("Unsupported column type: " + label);
      if (c.primaryKey && c.nullable) errors.push("Primary key cannot be nullable: " + label);
      if (project.dialect === "mysql" && c.type === "text" && (c.primaryKey || c.unique)) errors.push("MySQL TEXT cannot use this project's simple unique/primary key: " + label);
      if (c.reference) {
        const target = project.tables.find((x) => x.name === c.reference?.table);
        const targetColumn = target?.columns.find((x) => x.name === c.reference?.column);
        if (!targetColumn || !(targetColumn.primaryKey || targetColumn.unique)) errors.push("Foreign key requires an existing primary/unique target: " + label);
        else if (targetColumn.type !== c.type) errors.push("Foreign key type must match its target: " + label);
      }
    }
  }
  if (!errors.length) { try { dependencies(project); } catch (error) { errors.push(String(error instanceof Error ? error.message : error)); } }
  return [...new Set(errors)];
}
function renderProjectTable(t: ProjectTable, d: ProjectDialect): string {
    const definitions = t.columns.map((c) => {
      const parts = [quote(c.name, d), sqlType(c.type, d)];
      if (c.primaryKey || !c.nullable) parts.push("NOT NULL");
      if (c.primaryKey) parts.push("PRIMARY KEY");
      else if (c.unique) parts.push("UNIQUE");
      if (c.type === "boolean" && d === "sqlite") parts.push("CHECK (" + quote(c.name, d) + " IN (0, 1))");
      return "  " + parts.join(" ");
    });
    for (const c of t.columns) if (c.reference) definitions.push("  FOREIGN KEY (" + quote(c.name, d) + ") REFERENCES " + quote(c.reference.table, d) + " (" + quote(c.reference.column, d) + ")");
    return "CREATE TABLE " + quote(t.name, d) + " (\n" + definitions.join(",\n") + "\n)" + (d === "mysql" ? " ENGINE=InnoDB" : "") + ";";
}

export function generateProjectSql(project: DatabaseProject): string {
  const errors = validateProject(project);
  if (errors.length) throw new Error(errors.join("\n"));
  const d = project.dialect;
  const statements = dependencies(project).map((t) => renderProjectTable(t,d));
  return "-- Generated schema. Review target database before execution.\n-- Existing tables are not dropped or overwritten.\n" +
    (d === "sqlite" ? "PRAGMA foreign_keys = ON;\n\n" : "\n") + statements.join("\n\n") + "\n";
}
export type QueryOperator = "=" | "<>" | ">" | ">=" | "<" | "<=" | "IS NULL" | "IS NOT NULL";
export interface QueryDraft { table: string; columns: string[]; filter?: { column: string; operator: QueryOperator; value: string }; order?: { column: string; direction: "ASC" | "DESC" }; limit: number }
export interface PreparedProjectQuery { sql: string; parameters: (string | number | boolean)[] }
const operators: readonly QueryOperator[] = ["=", "<>", ">", ">=", "<", "<=", "IS NULL", "IS NOT NULL"];
function typedValue(c: ProjectColumn, value: string, dialect: ProjectDialect): string | number | boolean {
  if (c.type === "integer" || c.type === "bigint") {
    if (!/^-?\d+$/.test(value)) throw new Error("Enter a whole number for the filter.");
    const n = Number(value);
    if (!Number.isSafeInteger(n)) throw new Error("Integer is outside the safe preview range.");
    return n;
  }
  if (c.type === "decimal") {
    if (!/^-?\d+(?:\.\d+)?$/.test(value)) throw new Error("Enter a decimal number for the filter.");
    // Preserve exact decimal precision rather than converting to a floating-point value.
    return value;
  }
  if (c.type === "boolean") {
    if (value !== "true" && value !== "false") throw new Error("Enter true or false for the filter.");
    return dialect === "sqlite" ? (value === "true" ? 1 : 0) : value === "true";
  }
  return value;
}
export function generateProjectQuery(project: DatabaseProject, draft: QueryDraft): PreparedProjectQuery {
  const errors = validateProject(project);
  if (errors.length) throw new Error(errors.join("\n"));
  const t = project.tables.find((x) => x.name === draft.table);
  if (!t) throw new Error("Select a table.");
  const d = project.dialect;
  if (!draft.columns.length || new Set(draft.columns).size !== draft.columns.length || draft.columns.some((n) => !t.columns.some((c) => c.name === n))) throw new Error("Select valid, unique result columns.");
  if (!Number.isInteger(draft.limit) || draft.limit < 1 || draft.limit > 1000) throw new Error("Limit must be a whole number from 1 to 1000.");
  const parameters: PreparedProjectQuery["parameters"] = [];
  let sql = "SELECT " + draft.columns.map((n) => quote(n, d)).join(", ") + "\nFROM " + quote(t.name, d);
  if (draft.filter) {
    const f = draft.filter;
    const c = t.columns.find((x) => x.name === f.column);
    if (!c || !operators.includes(f.operator)) throw new Error("Invalid filter.");
    sql += "\nWHERE " + quote(c.name, d) + " " + f.operator;
    if (f.operator !== "IS NULL" && f.operator !== "IS NOT NULL") {
      parameters.push(typedValue(c, f.value, d));
      sql += d === "postgresql" ? " $1" : " ?";
    }
  }
  if (draft.order) {
    if (!t.columns.some((c) => c.name === draft.order?.column) || !["ASC", "DESC"].includes(draft.order.direction)) throw new Error("Invalid sort.");
    sql += "\nORDER BY " + quote(draft.order.column, d) + " " + draft.order.direction;
  }
  return { sql: sql + "\nLIMIT " + draft.limit + ";", parameters };
}

/** A portable, non-executable OpenAPI contract for read-only starter endpoints. */
export function generateProjectApiContract(project: DatabaseProject) {
  const errors = validateProject(project);
  if (errors.length) throw new Error(errors.join("\n"));
  const schemas: Record<string, unknown> = Object.create(null);
  const paths: Record<string, unknown> = Object.create(null);
  for (const t of project.tables) {
    const properties: Record<string, unknown> = Object.create(null);
    for (const c of t.columns) {
      const base: Record<string, unknown> =
        c.type === "integer" ? { type: "integer", format: "int32" } :
        c.type === "bigint" ? { type: "string", pattern: "^-?[0-9]+$" } :
        c.type === "decimal" ? { type: "string", pattern: "^-?[0-9]+(\\.[0-9]+)?$" } :
        c.type === "boolean" ? { type: "boolean" } :
        c.type === "date" ? { type: "string", format: "date" } :
        c.type === "datetime" ? { type: "string", format: "date-time" } :
        c.type === "varchar" ? { type: "string", maxLength: 255 } : { type: "string" };
      properties[c.name] = c.nullable ? { anyOf: [base, { type: "null" }] } : base;
    }
    schemas[t.name] = { type: "object", properties, required: t.columns.map((c) => c.name), additionalProperties: false };
    paths["/tables/" + t.name] = {
      get: {
        operationId: "list_" + t.name,
        summary: "List " + t.name,
        parameters: [
          { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 1000, default: 100 } },
          { name: "offset", in: "query", schema: { type: "integer", minimum: 0, default: 0 } },
        ],
        security: [{ bearerAuth: [] }],
        responses: {
          "200": { description: "Successful list response", content: { "application/json": { schema: { type: "array", items: { $ref: "#/components/schemas/" + t.name } } } } },
          "401": { description: "Authentication required" },
          "403": { description: "Access denied" },
        },
      },
    };
  }
  return {
    openapi: "3.1.0",
    info: { title: project.name, version: "0.1.0", description: "Draft read-only API contract. No server, authentication, authorization, or database query implementation is generated. Review exposed fields before implementation." },
    paths, components: { schemas, securitySchemes: { bearerAuth: { type: "http", scheme: "bearer" } } },
  };
}
export interface ProjectQualityCheck { id: string; description: string; sql: string }
/** Generates read-only violation-count queries. Does not run them. */
export function generateProjectQualityChecks(project: DatabaseProject): ProjectQualityCheck[] {
  const errors = validateProject(project);
  if (errors.length) throw new Error(errors.join("\n"));
  const d = project.dialect;
  const result: ProjectQualityCheck[] = [];
  for (const t of project.tables) {
    const from = quote(t.name, d);
    for (const c of t.columns) {
      const col = quote(c.name, d);
      const prefix = t.name + "." + c.name;
      if (!c.nullable || c.primaryKey) result.push({
        id: prefix + ".required", description: "Count missing required values in " + prefix,
        sql: "SELECT COUNT(*) AS violation_count FROM " + from + " WHERE " + col + " IS NULL;",
      });
      if (c.primaryKey || c.unique) result.push({
        id: prefix + ".unique", description: "Count duplicate non-null value groups in " + prefix,
        sql: "SELECT COUNT(*) AS violation_count FROM (SELECT " + col + " FROM " + from + " WHERE " + col + " IS NOT NULL GROUP BY " + col + " HAVING COUNT(*) > 1) AS duplicate_groups;",
      });
      if (c.reference) result.push({
        id: prefix + ".reference", description: "Count orphan references in " + prefix,
        sql: "SELECT COUNT(*) AS violation_count FROM " + from + " AS child WHERE child." + col + " IS NOT NULL AND NOT EXISTS (SELECT 1 FROM " + quote(c.reference.table, d) + " AS parent WHERE parent." + quote(c.reference.column, d) + " = child." + col + ");",
      });
    }
  }
  return result;
}

export interface ProjectMigrationPlan { sql: string; changes: string[]; blockers: string[] }
/**
 * Compare validated draft snapshots. Emit only safe additive schema changes;
 * any removal, rename or changed existing column blocks the entire SQL export.
 */
export function planProjectMigration(previous: DatabaseProject, next: DatabaseProject): ProjectMigrationPlan {
  const errors = [...validateProject(previous), ...validateProject(next)];
  if (previous.dialect !== next.dialect) errors.push("Migration requires the same database dialect in both snapshots.");
  if (errors.length) return { sql: "", changes: [], blockers: [...new Set(errors)] };
  const d = next.dialect;
  const statements: string[] = [], blockers: string[] = [], changes: string[] = [];
  const oldTables = new Map(previous.tables.map((t) => [t.name, t]));
  const newTables = new Map(next.tables.map((t) => [t.name, t]));
  for (const old of previous.tables) {
    const current = newTables.get(old.name);
    if (!current) { blockers.push("Removed or renamed table requires manual migration: " + old.name); continue; }
    const oldColumns = new Map(old.columns.map((c) => [c.name, c]));
    const nextColumns = new Map(current.columns.map((c) => [c.name, c]));
    for (const c of old.columns) {
      const updated = nextColumns.get(c.name);
      if (!updated) { blockers.push("Removed or renamed column requires manual migration: " + old.name + "." + c.name); continue; }
      const shape = (x: ProjectColumn) => [x.type, x.primaryKey, x.nullable, x.unique, x.reference?.table ?? "", x.reference?.column ?? ""];
      if (JSON.stringify(shape(c)) !== JSON.stringify(shape(updated))) blockers.push("Changed existing column requires manual migration: " + old.name + "." + c.name);
    }
    for (const c of current.columns) if (!oldColumns.has(c.name)) {
      if (!c.nullable || c.primaryKey || c.unique || c.reference) {
        blockers.push("New constrained/non-null column requires manual migration: " + old.name + "." + c.name);
        continue;
      }
      const check = c.type === "boolean" && d === "sqlite" ? " CHECK (" + quote(c.name,d) + " IN (0, 1))" : "";
      statements.push("ALTER TABLE " + quote(old.name,d) + " ADD COLUMN " + quote(c.name,d) + " " + sqlType(c.type,d) + check + ";");
      changes.push("Add nullable column " + old.name + "." + c.name);
    }
  }
  for (const t of dependencies(next)) if (!oldTables.has(t.name)) {
    statements.push(renderProjectTable(t,d)); changes.push("Create table " + t.name);
  }
  // No partial script if a change needs a manual decision.
  if (blockers.length) return { sql: "", changes, blockers };
  return { sql: statements.length ? "-- Additive migration preview; verify the real schema before applying.\n" +
      (d === "sqlite" ? "PRAGMA foreign_keys = ON;\n\n" : "\n") + statements.join("\n\n") + "\n" : "",
    changes, blockers: [] };
}
