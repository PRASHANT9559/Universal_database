import { shallowRef } from "vue";
import { DATABASE_TYPES, type DatabaseType } from "@/types/generated/databaseTypes";
import { safeLocalStorageGet, safeLocalStorageSet } from "@/lib/backend/safeStorage";

const key = "dbx.enabledDatabaseTypes.v1";

function readEnabled(): ReadonlySet<DatabaseType> {
  try {
    const raw: unknown = JSON.parse(safeLocalStorageGet(key) ?? "[]");
    if (Array.isArray(raw)) return new Set(DATABASE_TYPES.filter(type => raw.includes(type)));
  } catch {
    // Invalid preferences must never implicitly enable a driver.
  }
  return new Set();
}

const enabled = shallowRef(readEnabled());
if (typeof window !== "undefined") {
  window.addEventListener("storage", event => {
    if (event.key === key || event.key === null) enabled.value = readEnabled();
  });
}

export function databaseEnabled(type: DatabaseType) {
  return enabled.value.has(type);
}

export function setDatabaseEnabled(type: DatabaseType, on: boolean) {
  const next = new Set(enabled.value);
  if (on) next.add(type);
  else next.delete(type);
  enabled.value = next;
  return safeLocalStorageSet(key, JSON.stringify([...next]));
}

export function requireDatabaseEnabled(type: DatabaseType) {
  if (!databaseEnabled(type)) {
    throw new Error(`${type} is OFF. Open Welcome → Database switches and turn it ON before connecting.`);
  }
}
