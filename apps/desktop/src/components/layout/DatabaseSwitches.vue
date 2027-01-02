<script setup lang="ts">
import { computed, ref } from "vue";
import DatabaseIcon from "@/components/icons/DatabaseIcon.vue";
import { DATABASE_TYPES, type DatabaseType } from "@/types/generated/databaseTypes";
import { databaseEnabled, setDatabaseEnabled } from "@/lib/connection/databaseActivation";
import { useConnectionStore } from "@/stores/connectionStore";

const store = useConnectionStore();
const search = ref("");
const saved = ref(true);
const labels: Partial<Record<DatabaseType, string>> = {
  mysql: "MySQL", postgres: "PostgreSQL", sqlite: "SQLite", mongodb: "MongoDB",
  sqlserver: "SQL Server", redis: "Redis", oracle: "Oracle", duckdb: "DuckDB",
  jdbc: "JDBC", plugin: "Plugin drivers", clickhouse: "ClickHouse", dynamodb: "DynamoDB",
};
const label = (type: DatabaseType) => labels[type] ?? type[0].toUpperCase() + type.slice(1);
const count = computed(() => DATABASE_TYPES.filter(databaseEnabled).length);
const matches = computed(() => DATABASE_TYPES.filter(type =>
  (type + " " + label(type)).toLowerCase().includes(search.value.trim().toLowerCase())));
const busy = computed(() => new Set(store.connections
  .filter(c => store.connectedIds.has(c.id) || store.connectingIds.has(c.id))
  .map(c => c.db_type)));

function toggle(type: DatabaseType) {
  if (databaseEnabled(type) && busy.value.has(type)) return;
  saved.value = setDatabaseEnabled(type, !databaseEnabled(type));
}
</script>

<template>
  <section class="@container rounded-xl border bg-background p-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-sm font-semibold">Database switches <span class="ml-1 text-xs text-muted-foreground">{{ count }} / {{ DATABASE_TYPES.length }} ON</span></h2>
      <input v-model="search" type="search" placeholder="Find a database" aria-label="Find a database" class="w-full rounded-md border bg-background px-3 py-1.5 text-xs @sm:w-48" />
    </div>
    <p class="my-2 text-xs leading-5 text-muted-foreground">Turn on a type before connecting. This device remembers your choices. Disconnect active sessions here before switching off.</p>
    <div class="grid max-h-44 gap-2 overflow-y-auto p-1 @sm:grid-cols-2 @2xl:grid-cols-3">
      <button v-for="type in matches" :key="type" type="button" role="switch"
        :aria-label="label(type)" :aria-checked="databaseEnabled(type)"
        :disabled="databaseEnabled(type) && busy.has(type)"
        class="flex min-w-0 items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60"
        :class="databaseEnabled(type) && 'border-primary bg-primary/5'" @click="toggle(type)">
        <DatabaseIcon :db-type="type" class="size-4 shrink-0" />
        <span class="flex-1 truncate">{{ label(type) }}</span>
        <span class="font-medium">{{ databaseEnabled(type) ? (busy.has(type) ? "ON · In use" : "ON") : "OFF" }}</span>
        <span aria-hidden="true" class="w-7 shrink-0 rounded-full p-0.5" :class="databaseEnabled(type) ? 'bg-primary' : 'bg-muted-foreground'">
          <span class="block size-3 rounded-full bg-background transition-transform" :class="databaseEnabled(type) && 'translate-x-3'" />
        </span>
      </button>
      <p v-if="!matches.length" class="text-xs text-muted-foreground">No matching database</p>
    </div>
    <p v-if="!saved" role="status" class="mt-2 text-xs text-destructive">Could not save. Changes apply only to this window.</p>
  </section>
</template>
