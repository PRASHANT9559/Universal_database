// @vitest-environment happy-dom
import { createApp, nextTick, reactive } from "vue";
import { expect, it, vi } from "vitest";
import { DATABASE_TYPES } from "@/types/generated/databaseTypes";
import { databaseEnabled } from "@/lib/connection/databaseActivation";
import { connectDb, testConnectionWithInfo } from "@/lib/backend/api";
import type { ConnectionConfig } from "@/types/database";
import DatabaseSwitches from "./DatabaseSwitches.vue";

const request = vi.hoisted(() => vi.fn(async () => "ok"));
vi.mock("@/lib/backend/http", () => ({ connectDb: request, testConnectionWithInfo: request }));
vi.mock("@/components/icons/DatabaseIcon.vue", () => ({ default: { template: "<span />" } }));
vi.mock("@/stores/connectionStore", () => ({ useConnectionStore: () => store }));
const store = reactive({ connections: [{ id: "a", db_type: "mysql" }], connectedIds: new Set<string>(), connectingIds: new Set<string>() });

it("starts off, gates requests, persists and protects active sessions", async () => {
  const root = document.createElement("div");
  const app = createApp(DatabaseSwitches);
  app.mount(root);
  const mysql = { db_type: "mysql" } as ConnectionConfig;
  const button = root.querySelector<HTMLButtonElement>('[aria-label="MySQL"]')!;
  expect(root.querySelectorAll('[aria-checked="false"]')).toHaveLength(DATABASE_TYPES.length);
  await expect(connectDb(mysql)).rejects.toThrow("OFF");
  await expect(testConnectionWithInfo(mysql)).rejects.toThrow("OFF");
  expect(request).not.toHaveBeenCalled();
  button.click();
  await nextTick();
  expect(button.getAttribute("aria-checked")).toBe("true");
  await expect(connectDb(mysql)).resolves.toBe("ok");
  expect(databaseEnabled("postgres")).toBe(false);
  expect(localStorage.getItem("dbx.enabledDatabaseTypes.v1")).toBe('["mysql"]');
  store.connectedIds.add("a");
  await nextTick();
  expect(button.disabled).toBe(true);
  store.connectedIds.clear();
  await nextTick();
  button.click();
  await expect(connectDb(mysql)).rejects.toThrow("OFF");
  app.unmount();
});
