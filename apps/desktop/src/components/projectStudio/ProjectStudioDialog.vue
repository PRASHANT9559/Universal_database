<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { copyToClipboard } from "@/lib/common/clipboard";
import { saveTextFile, sanitizeExportBaseName } from "@/lib/export/saveTextFile";
import {
  PROJECT_COLUMN_TYPES, PROJECT_DIALECTS, PROJECT_TEMPLATES, createProject, newProjectColumn, newProjectTable,
  validateProject, generateProjectSql, generateProjectQuery, generateProjectApiContract, generateProjectQualityChecks, planProjectMigration, type DatabaseProject, type ProjectTemplateId, type ProjectColumn, type QueryOperator,
} from "@/lib/projectStudio/projectStudio";

const { t } = useI18n();
const open = defineModel<boolean>("open", { default: false });
const template = ref<ProjectTemplateId>("blank");
const project = ref(createProject("blank"));
const selectedTable = ref(0);
const view = ref<"schema" | "query" | "api" | "quality" | "migration">("schema");
const snapshots = ref<{ id: number; project: DatabaseProject }[]>([]);
const baselineId = ref(0);
let nextSnapshotId = 1;
const baseline = computed(() => snapshots.value.find((snapshot) => snapshot.id === baselineId.value));
const migrationPlan = computed(() => baseline.value ? planProjectMigration(baseline.value.project, project.value) : { sql: "", changes: [], blockers: [] });
function captureSnapshot() {
  if (errors.value.length) return;
  const id = nextSnapshotId++;
  snapshots.value.push({ id, project: JSON.parse(JSON.stringify(project.value)) as DatabaseProject });
  if (snapshots.value.length > 10) snapshots.value.shift();
  baselineId.value = id;
  status.value = "";
}
const resultColumns = ref<string[]>([]);
const filterColumn = ref("");
const filterOperator = ref<QueryOperator>("=");
const filterValue = ref("");
const sortColumn = ref("");
const sortDirection = ref<"ASC" | "DESC">("ASC");
const limit = ref(100);
const status = ref("");
const operationError = ref("");
const busy = ref(false);
const table = computed(() => project.value.tables[selectedTable.value]);
const operators: QueryOperator[] = ["=", "<>", ">", ">=", "<", "<=", "IS NULL", "IS NOT NULL"];
const errors = computed(() => validateProject(project.value));
const schemaSql = computed(() => errors.value.length ? "" : generateProjectSql(project.value));
const queryResult = computed(() => {
  if (view.value !== "query" || !table.value || errors.value.length) return { sql: "", parameters: [], error: "" };
  try {
    const generated = generateProjectQuery(project.value, {
      table: table.value.name, columns: resultColumns.value, limit: Number(limit.value),
      filter: filterColumn.value ? { column: filterColumn.value, operator: filterOperator.value, value: filterValue.value } : undefined,
      order: sortColumn.value ? { column: sortColumn.value, direction: sortDirection.value } : undefined,
    });
    return { ...generated, error: "" };
  } catch (error) { return { sql: "", parameters: [], error: error instanceof Error ? error.message : String(error) }; }
});
const preview = computed(() => {
  if (errors.value.length) return "";
  if (view.value === "schema") return schemaSql.value;
  if (view.value === "query") return queryResult.value.sql;
  if (view.value === "migration") return migrationPlan.value.sql;
  if (view.value === "api") return JSON.stringify(generateProjectApiContract(project.value), null, 2);
  return generateProjectQualityChecks(project.value).map((check) => "-- " + check.description + "\n" + check.sql).join("\n\n");
});
const exportBase = computed(() => sanitizeExportBaseName(project.value.name) || "database-project");
const references = computed(() => project.value.tables.flatMap((target) =>
  target.columns.filter((c) => c.primaryKey || c.unique).map((c) => ({ table: target.name, column: c.name, type: c.type })),
));

watch(() => [selectedTable.value, table.value?.name, ...(table.value?.columns.map((c) => c.name) ?? [])], () => {
  const names = table.value?.columns.map((c) => c.name) ?? [];
  resultColumns.value = [...names];
  filterColumn.value = "";
  sortColumn.value = "";
  status.value = "";
  operationError.value = "";
}, { immediate: true });
watch(view, () => { status.value = ""; operationError.value = ""; });

function loadTemplate() {
  project.value = createProject(template.value, project.value.dialect);
  selectedTable.value = 0;
  view.value = "schema";
  status.value = "";
  operationError.value = "";
}
function nextName(prefix: string, existing: string[]) {
  const used = new Set(existing.map((n) => n.toLowerCase()));
  for (let i = 1; i <= 1000; i++) if (!used.has(prefix + "_" + i)) return prefix + "_" + i;
  throw new Error("No available default name.");
}
function addTable() {
  if (project.value.tables.length >= 30) return;
  project.value.tables.push(newProjectTable(nextName("table", project.value.tables.map((x) => x.name))));
  selectedTable.value = project.value.tables.length - 1;
}
function removeTable() {
  if (project.value.tables.length <= 1) return;
  project.value.tables.splice(selectedTable.value, 1);
  selectedTable.value = Math.max(0, selectedTable.value - 1);
}
function addColumn() {
  if (!table.value || table.value.columns.length >= 60) return;
  table.value.columns.push(newProjectColumn(nextName("column", table.value.columns.map((c) => c.name))));
}
function removeColumn(index: number) {
  if (!table.value || table.value.columns.length <= 1) return;
  table.value.columns.splice(index, 1);
}
function setPrimary(column: ProjectColumn) {
  for (const c of table.value?.columns ?? []) c.primaryKey = c === column;
  column.nullable = false;
}
function referenceValue(column: ProjectColumn) {
  return column.reference ? JSON.stringify([column.reference.table, column.reference.column]) : "";
}
function setReference(column: ProjectColumn, event: Event) {
  const value = (event.target as HTMLSelectElement).value;
  const target = references.value.find((x) => JSON.stringify([x.table, x.column]) === value);
  column.reference = target ? { table: target.table, column: target.column } : undefined;
}
function changeColumnType(column: ProjectColumn, event: Event) {
  const value = (event.target as HTMLSelectElement).value;
  const type = PROJECT_COLUMN_TYPES.find((x) => x === value);
  if (type) column.type = type;
}
async function perform(action: () => Promise<void>) {
  if (busy.value) return;
  busy.value = true; status.value = ""; operationError.value = "";
  try { await action(); } catch (error) { operationError.value = error instanceof Error ? error.message : String(error); }
  finally { busy.value = false; }
}
function copyPreview() {
  const sql = preview.value;
  if (!sql) return;
  void perform(async () => { await copyToClipboard(sql); status.value = t("projectStudio.copied"); });
}
function exportPreview() {
  const sql = preview.value;
  if (!sql) return;
  const queryMode = view.value === "query";
  const contents = queryMode ? JSON.stringify({ dialect: project.value.dialect, sql, parameters: queryResult.value.parameters }, null, 2) : sql;
  const jsonMode = queryMode || view.value === "api";
  const name = exportBase.value + (queryMode ? "-prepared-query.json" : view.value === "api" ? "-openapi.json" : view.value === "quality" ? "-quality-checks.sql" : view.value === "migration" ? "-migration.sql" : ".sql");
  void perform(async () => {
    const saved = await saveTextFile(contents, name, jsonMode ? "JSON" : "SQL", jsonMode ? "json" : "sql");
    if (saved) status.value = t("projectStudio.exported");
  });
}
function exportProject() {
  if (errors.value.length) return;
  const contents = JSON.stringify({ version: 1, ...project.value }, null, 2);
  void perform(async () => {
    const saved = await saveTextFile(contents, exportBase.value + "-project.json", "JSON", "json");
    if (saved) status.value = t("projectStudio.exported");
  });
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="max-w-6xl gap-3">
      <DialogHeader>
        <DialogTitle>{{ t("projectStudio.title") }}</DialogTitle>
        <DialogDescription>{{ t("projectStudio.description") }}</DialogDescription>
      </DialogHeader>
      <div class="min-h-0 max-h-[65vh] space-y-3 overflow-y-auto pr-1">
        <div class="grid gap-2 sm:grid-cols-3">
          <label class="space-y-1 text-xs">{{ t("projectStudio.name") }}<Input v-model="project.name" maxlength="100" /></label>
          <label class="space-y-1 text-xs">{{ t("projectStudio.engine") }}
            <select v-model="project.dialect" class="h-9 w-full rounded-md border bg-background px-2 text-sm">
              <option v-for="engine in PROJECT_DIALECTS" :key="engine" :value="engine">{{ t("projectStudio.engines." + engine) }}</option>
            </select>
          </label>
          <div class="space-y-1 text-xs">
            <label class="block">{{ t("projectStudio.template") }}
              <select v-model="template" class="h-9 w-full rounded-md border bg-background px-2 text-sm">
                <option v-for="item in PROJECT_TEMPLATES" :key="item" :value="item">{{ t("projectStudio.templates." + item) }}</option>
              </select>
            </label>
            <Button size="sm" variant="outline" :disabled="busy" @click="loadTemplate">{{ t("projectStudio.loadTemplate") }}</Button>
          </div>
        </div>
        <div class="grid min-w-0 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          <section class="min-w-0 space-y-3 rounded-md border p-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h3 class="font-medium">{{ t("projectStudio.tables") }}</h3>
              <Button size="sm" variant="outline" :disabled="project.tables.length >= 30" @click="addTable">{{ t("projectStudio.addTable") }}</Button>
            </div>
            <div class="flex flex-wrap gap-1">
              <Button v-for="(item, index) in project.tables" :key="index" size="sm" :variant="selectedTable === index ? 'default' : 'outline'" @click="selectedTable = index">{{ item.name || t("projectStudio.unnamed") }}</Button>
            </div>
            <template v-if="table">
              <div class="flex items-end gap-2">
                <label class="min-w-0 flex-1 space-y-1 text-xs">{{ t("projectStudio.tableName") }}<Input v-model="table.name" maxlength="63" /></label>
                <Button size="sm" variant="outline" :disabled="project.tables.length <= 1" @click="removeTable">{{ t("projectStudio.removeTable") }}</Button>
              </div>
              <div class="space-y-2">
                <div v-for="(column, index) in table.columns" :key="index" class="space-y-2 rounded-md border bg-muted/15 p-2">
                  <div class="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-1.5">
                    <label class="min-w-0 space-y-1 text-xs">{{ t("projectStudio.column") }}<Input v-model="column.name" maxlength="63" /></label>
                    <label class="min-w-0 space-y-1 text-xs">{{ t("projectStudio.type") }}
                      <select :value="column.type" class="h-9 w-full rounded-md border bg-background px-1 text-xs" @change="changeColumnType(column, $event)">
                        <option v-for="type in PROJECT_COLUMN_TYPES" :key="type" :value="type">{{ type }}</option>
                      </select>
                    </label>
                    <Button size="sm" variant="ghost" class="self-end" :disabled="table.columns.length <= 1" @click="removeColumn(index)">{{ t("projectStudio.remove") }}</Button>
                  </div>
                  <div class="flex flex-wrap gap-3 text-xs">
                    <label class="flex items-center gap-1"><input type="radio" name="project-studio-primary" :checked="column.primaryKey" @change="setPrimary(column)" />{{ t("projectStudio.primary") }}</label>
                    <label class="flex items-center gap-1"><input v-model="column.nullable" type="checkbox" :disabled="column.primaryKey" />{{ t("projectStudio.nullable") }}</label>
                    <label class="flex items-center gap-1"><input v-model="column.unique" type="checkbox" :disabled="column.primaryKey" />{{ t("projectStudio.unique") }}</label>
                  </div>
                  <label class="block space-y-1 text-xs">{{ t("projectStudio.reference") }}
                    <select :value="referenceValue(column)" class="h-8 w-full rounded-md border bg-background px-1 text-xs" @change="setReference(column, $event)">
                      <option value="">{{ t("projectStudio.none") }}</option>
                      <option v-if="column.reference && !references.some((x) => x.table === column.reference?.table && x.column === column.reference?.column && x.type === column.type)" :value="referenceValue(column)" disabled>{{ t("projectStudio.invalidReference") }}</option>
                      <option v-for="target in references.filter((x) => x.type === column.type)" :key="JSON.stringify([target.table, target.column])" :value="JSON.stringify([target.table, target.column])">{{ target.table }}.{{ target.column }}</option>
                    </select>
                  </label>
                </div>
              </div>
              <Button size="sm" variant="outline" :disabled="table.columns.length >= 60" @click="addColumn">{{ t("projectStudio.addColumn") }}</Button>
            </template>
          </section>
          <section class="min-w-0 space-y-3 rounded-md border p-3">
            <div class="flex flex-wrap gap-1">
              <Button size="sm" :variant="view === 'schema' ? 'default' : 'outline'" @click="view = 'schema'">{{ t("projectStudio.schema") }}</Button>
              <Button size="sm" :variant="view === 'query' ? 'default' : 'outline'" @click="view = 'query'">{{ t("projectStudio.query") }}</Button>
              <Button size="sm" :variant="view === 'api' ? 'default' : 'outline'" @click="view = 'api'">{{ t("projectStudio.api") }}</Button>
              <Button size="sm" :variant="view === 'quality' ? 'default' : 'outline'" @click="view = 'quality'">{{ t("projectStudio.quality") }}</Button>
              <Button size="sm" :variant="view === 'migration' ? 'default' : 'outline'" @click="view = 'migration'">{{ t("projectStudio.migration") }}</Button>
            </div>
            <ul v-if="errors.length" role="alert" class="list-disc space-y-1 pl-4 text-xs text-destructive">
              <li v-for="error in errors" :key="error">{{ error }}</li>
            </ul>
            <template v-if="view === 'query' && table">
              <p class="text-xs text-muted-foreground">{{ t("projectStudio.queryHint") }}</p>
              <fieldset class="space-y-2 rounded-md border p-2">
                <legend class="px-1 text-xs">{{ t("projectStudio.resultColumns") }}</legend>
                <div class="flex flex-wrap gap-2 text-xs">
                  <label v-for="(column, index) in table.columns" :key="index" class="flex items-center gap-1"><input v-model="resultColumns" type="checkbox" :value="column.name" />{{ column.name }}</label>
                </div>
              </fieldset>
              <div class="grid gap-2 sm:grid-cols-2">
                <label class="space-y-1 text-xs">{{ t("projectStudio.filter") }}
                  <select v-model="filterColumn" class="h-8 w-full rounded-md border bg-background px-2">
                    <option value="">{{ t("projectStudio.none") }}</option>
                    <option v-for="(column, index) in table.columns" :key="index" :value="column.name">{{ column.name }}</option>
                  </select>
                </label>
                <label class="space-y-1 text-xs">{{ t("projectStudio.operator") }}
                  <select v-model="filterOperator" :disabled="!filterColumn" class="h-8 w-full rounded-md border bg-background px-2">
                    <option v-for="op in operators" :key="op">{{ op }}</option>
                  </select>
                </label>
                <label v-if="filterColumn && filterOperator !== 'IS NULL' && filterOperator !== 'IS NOT NULL'" class="space-y-1 text-xs sm:col-span-2">{{ t("projectStudio.value") }}<Input v-model="filterValue" /></label>
                <label class="space-y-1 text-xs">{{ t("projectStudio.order") }}
                  <select v-model="sortColumn" class="h-8 w-full rounded-md border bg-background px-2">
                    <option value="">{{ t("projectStudio.none") }}</option>
                    <option v-for="(column, index) in table.columns" :key="index" :value="column.name">{{ column.name }}</option>
                  </select>
                </label>
                <label class="space-y-1 text-xs">{{ t("projectStudio.direction") }}
                  <select v-model="sortDirection" :disabled="!sortColumn" class="h-8 w-full rounded-md border bg-background px-2"><option>ASC</option><option>DESC</option></select>
                </label>
                <label class="space-y-1 text-xs">{{ t("projectStudio.limit") }}<input v-model.number="limit" type="number" min="1" max="1000" class="h-8 w-full rounded-md border bg-background px-2" /></label>
              </div>
              <p v-if="queryResult.error" role="alert" class="text-xs text-destructive">{{ queryResult.error }}</p>
            </template>
            <template v-if="view === 'migration'">
              <p class="text-xs text-muted-foreground">{{ t("projectStudio.migrationHint") }}</p>
              <Button size="sm" variant="outline" :disabled="errors.length > 0" @click="captureSnapshot">{{ t("projectStudio.captureSnapshot") }}</Button>
              <label v-if="snapshots.length" class="block space-y-1 text-xs">{{ t("projectStudio.baseline") }}
                <select v-model.number="baselineId" class="h-8 w-full rounded-md border bg-background px-2">
                  <option v-for="snapshot in snapshots" :key="snapshot.id" :value="snapshot.id">#{{ snapshot.id }} — {{ snapshot.project.name }} ({{ snapshot.project.dialect }})</option>
                </select>
              </label>
              <p v-if="baseline && !migrationPlan.changes.length && !migrationPlan.blockers.length" class="text-xs text-muted-foreground">{{ t("projectStudio.noChanges") }}</p>
              <ul v-if="migrationPlan.blockers.length" role="alert" class="list-disc space-y-1 pl-4 text-xs text-destructive">
                <li v-for="blocker in migrationPlan.blockers" :key="blocker">{{ blocker }}</li>
              </ul>
              <ul v-if="migrationPlan.changes.length" class="list-disc space-y-1 pl-4 text-xs">
                <li v-for="change in migrationPlan.changes" :key="change">{{ change }}</li>
              </ul>
            </template>
            <p v-if="view === 'api' || view === 'quality'" class="text-xs text-muted-foreground">{{ t(view === "api" ? "projectStudio.apiHint" : "projectStudio.qualityHint") }}</p>
            <pre class="max-h-64 select-text overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted p-3 text-xs" data-native-clipboard>{{ preview || t(view === "migration" ? "projectStudio.noMigration" : "projectStudio.noPreview") }}</pre>
            <div v-if="view === 'query' && preview" class="space-y-1">
              <p class="text-xs font-medium">{{ t("projectStudio.parameters") }}</p>
              <pre class="max-h-32 select-text overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted p-2 text-xs" data-native-clipboard>{{ JSON.stringify(queryResult.parameters, null, 2) }}</pre>
            </div>
            <div class="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" :disabled="!preview || busy" @click="copyPreview">{{ t(view === "api" ? "projectStudio.copyJson" : "projectStudio.copy") }}</Button>
              <Button size="sm" :disabled="!preview || busy" @click="exportPreview">{{ t(view === "query" ? "projectStudio.exportQuery" : view === "api" ? "projectStudio.exportApi" : view === "quality" ? "projectStudio.exportQuality" : "projectStudio.exportSql") }}</Button>
            </div>
          </section>
        </div>
        <p v-if="status" role="status" class="text-xs text-muted-foreground">{{ status }}</p>
        <p v-if="operationError" role="alert" class="text-xs text-destructive">{{ operationError }}</p>
      </div>
      <DialogFooter>
        <Button variant="outline" :disabled="errors.length > 0 || busy" @click="exportProject">{{ t("projectStudio.exportProject") }}</Button>
        <Button variant="ghost" @click="open = false">{{ t("projectStudio.close") }}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
