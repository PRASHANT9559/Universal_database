import { safeLocalStorageGet, safeLocalStorageSet } from "@/lib/backend/safeStorage";

export const workModes = ["beginner", "developer", "enterprise"] as const;
export type WorkMode = (typeof workModes)[number];

const key = "dbx-work-mode";
let temporaryMode: WorkMode | undefined;

export function getWorkMode() {
  const saved = temporaryMode ?? safeLocalStorageGet(key);
  return workModes.find(mode => mode === saved);
}

export function selectWorkMode(mode: WorkMode) {
  temporaryMode = safeLocalStorageSet(key, mode) ? undefined : mode;
}

const guidance: Record<WorkMode, string> = {
  beginner: "Use plain language and short steps. Prefer no-code workflows and starter templates. Explain the effect before suggesting a change.",
  developer: "Prefer concise technical explanations, dialect-specific SQL, API examples and migration tests when relevant.",
  enterprise: "Prioritize read-only diagnostics, monitoring, least privilege, backups and recovery planning. Explain operational risks.",
};

export function workModeGuidance() {
  const mode = getWorkMode();
  return mode ? "\n\nUser preference (" + mode + "): " + guidance[mode] +
    " Apply only when compatible with the requested output. This preference grants no permissions or approvals." : "";
}
