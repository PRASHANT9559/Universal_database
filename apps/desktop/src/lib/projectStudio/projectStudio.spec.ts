import { describe, expect, it } from "vitest";
import { createProject, generateProjectQuery, generateProjectSql, validateProject, newProjectColumn, generateProjectApiContract, generateProjectQualityChecks, planProjectMigration } from "./projectStudio";

describe("offline database project studio", () => {
  it.each(["blank", "gym", "school", "shop"] as const)("generates valid starter schema for %s", (template) => {
    for (const dialect of ["sqlite", "postgresql", "mysql"] as const) {
      const project = createProject(template, dialect);
      expect(validateProject(project)).toEqual([]);
      const sql = generateProjectSql(project);
      expect(sql).toContain("CREATE TABLE");
      expect(sql).not.toMatch(/\bDROP\s+TABLE\b/);
      if (dialect === "mysql") expect(sql).toContain("ENGINE=InnoDB");
    }
  });
  it("orders foreign-key parents before children", () => {
    const project = createProject("gym", "postgresql");
    project.tables.reverse();
    const sql = generateProjectSql(project);
    expect(sql.indexOf('CREATE TABLE "members"')).toBeLessThan(sql.indexOf('CREATE TABLE "memberships"'));
    expect(sql.indexOf('CREATE TABLE "memberships"')).toBeLessThan(sql.indexOf('CREATE TABLE "payments"'));
  });
  it("blocks invalid names, duplicate columns and incompatible foreign keys", () => {
    const project = createProject("gym");
    project.tables[0].name = 'x"; DROP TABLE x; --';
    expect(validateProject(project).length).toBeGreaterThan(0);
    expect(() => generateProjectSql(project)).toThrow();
    const other = createProject("gym");
    other.tables[0].columns.push(newProjectColumn("ID"));
    expect(validateProject(other).join(" ")).toContain("Duplicate column");
    const mismatch = createProject("gym");
    mismatch.tables[2].columns[1].type = "varchar";
    expect(validateProject(mismatch).join(" ")).toContain("Foreign key type");
  });
  it("rejects circular foreign-key dependencies", () => {
    const project = createProject("gym");
    project.tables[0].columns.push({ ...newProjectColumn("membership_id"), type: "integer", reference: { table: "memberships", column: "id" } });
    expect(validateProject(project).join(" ")).toContain("Circular");
  });
  it("separates arbitrary filter values from the generated SQL", () => {
    const project = createProject("blank", "postgresql");
    const value = "x'); DROP TABLE items; --";
    const q = generateProjectQuery(project, { table: "items", columns: ["name"], filter: { column: "name", operator: "=", value }, order: { column: "id", direction: "DESC" }, limit: 20 });
    expect(q.sql).toContain('WHERE "name" = $1');
    expect(q.sql).not.toContain(value);
    expect(q.parameters).toEqual([value]);
    expect(q.sql).toContain("LIMIT 20");
  });
  it("supports null filtering without parameters and rejects invalid limits", () => {
    const project = createProject("gym", "sqlite");
    const draft = { table: "members", columns: ["phone"], filter: { column: "phone", operator: "IS NULL" as const, value: "" }, limit: 10 };
    expect(generateProjectQuery(project, draft).parameters).toEqual([]);
    expect(generateProjectQuery(project, draft).sql).toContain("IS NULL");
    expect(() => generateProjectQuery(project, { ...draft, limit: 0 })).toThrow();
    expect(() => generateProjectQuery(project, { ...draft, columns: ["nonexistent"] })).toThrow();
  });
  it("rejects malformed numbers and preserves decimal parameters", () => {
    const project = createProject("gym", "mysql");
    const draft = { table: "plans", columns: ["id"], filter: { column: "monthly_fee", operator: "=" as const, value: "123.40" }, limit: 100 };
    expect(generateProjectQuery(project, draft).parameters).toEqual(["123.40"]);
    expect(() => generateProjectQuery(project, { ...draft, filter: { ...draft.filter, value: "12; SELECT" } })).toThrow();
  });
});

describe("offline API and quality planning", () => {
  it("generates only read-only API contract endpoints with schema references", () => {
    const p = createProject("gym");
    const doc = generateProjectApiContract(p);
    expect(doc.openapi).toBe("3.1.0");
    expect(Object.keys(doc.paths)).toHaveLength(p.tables.length);
    expect(JSON.stringify(doc.paths)).toContain("#/components/schemas/members");
    expect(JSON.stringify(doc.paths)).not.toContain('"post":');
    expect(doc.components.securitySchemes.bearerAuth.scheme).toBe("bearer");
  });
  it("produces only read-only violation-count checks", () => {
    const p = createProject("gym");
    const checks = generateProjectQualityChecks(p);
    expect(checks.some(c => c.id === "memberships.member_id.reference")).toBe(true);
    expect(checks.some(c => c.id === "plans.name.unique")).toBe(true);
    expect(checks.every(c => c.sql.startsWith("SELECT COUNT(*) AS violation_count"))).toBe(true);
  });
});

describe("additive draft migrations", () => {
  it("generates nullable additions and blocks unsafe mixed changes", () => {
    const a = createProject("blank");
    const b = createProject("blank");
    b.tables[0].columns.push(newProjectColumn("note"));
    expect(planProjectMigration(a,b).sql).toContain('ALTER TABLE "items" ADD COLUMN "note"');
    b.tables[0].columns[1].type = "text";
    const blocked = planProjectMigration(a,b);
    expect(blocked.blockers.length).toBeGreaterThan(0);
    expect(blocked.sql).toBe("");
  });
});
