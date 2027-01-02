# 04 — Frontend UI, user experience aur accessibility

**Baseline commit:** `3b25d754a6f88e65465ec4d2c64c0fccdbfa579b`

**Status:** Static source evidence; runtime verification pending. Sabhi explanations Roman Hinglish mein hain.

Professional workbench ke useful controls ko preserve karte hue beginner flow improve karna hai. UI run/click test nahi hua.

## Source-level evidence
Har row mein relevant source/declaration mile hain. Ye feature ki full implementation ya pass result ka proof nahi. Exact source pinned commit par clickable hai.

| ID | Capability / signal | Source evidence | Kya mila / limitation |
|---|---|---|---|
| 04-01 | Connection sidebar | [apps/desktop/src/components/layout/AppSidebar.vue#L246](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/components/layout/AppSidebar.vue#L246) | Sidebar template aur resize width state mila. |
| 04-02 | Connection grouping | [apps/desktop/src/components/layout/AppSidebar.vue#L281](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/components/layout/AppSidebar.vue#L281) | Selected connections ko group mein move karne ka UI control. |
| 04-03 | Delete confirmation | [apps/desktop/src/components/layout/AppSidebar.vue#L301](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/components/layout/AppSidebar.vue#L301) | Destructive action confirmation state; actual dialog test needed. |
| 04-04 | Responsive toolbar | [apps/desktop/src/components/layout/AppToolbar.vue#L345](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/components/layout/AppToolbar.vue#L345) | Toolbar adaptation code hai. |
| 04-05 | Query tabs | [apps/desktop/src/components/layout/SqlEditorWorkspace.vue#L148](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/components/layout/SqlEditorWorkspace.vue#L148) | Active query tab handling. |
| 04-06 | Vertical tabs | [apps/desktop/src/components/layout/SqlEditorWorkspace.vue#L126](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/components/layout/SqlEditorWorkspace.vue#L126) | Left/right tab placement source. |
| 04-07 | Table structure editor | [apps/desktop/src/components/structure/TableStructureEditor.vue#L21](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/components/structure/TableStructureEditor.vue#L21) | Visual designer/column paste component imports. |
| 04-08 | Data grid actions | [apps/desktop/src/composables/useDataGridActions.ts#L62](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/composables/useDataGridActions.ts#L62) | Grid action composable exists; all actions test pending. |
| 04-09 | Grid save confirmation | [apps/desktop/src/composables/useDataGridSaveConfirmation.ts#L5](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/composables/useDataGridSaveConfirmation.ts#L5) | Save confirmation hook. |
| 04-10 | ER diagram live/draft | [apps/desktop/src/lib/diagram/erDiagram.ts#L4](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/lib/diagram/erDiagram.ts#L4) | Live/draft table representation. |
| 04-11 | Field lineage | [apps/desktop/src/lib/diagram/fieldLineage.ts#L63](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/lib/diagram/fieldLineage.ts#L63) | Lineage analyzer; certainty/likely/possible confidence values. |
| 04-12 | Language switch | [apps/desktop/src/i18n/index.ts#L141](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/i18n/index.ts#L141) | Existing language control; completeness audit pending. |

## Next verification checklist
- [ ] Beginner/Developer/Enterprise modes abhi proposed hain; existing equivalent full trace baaki.
- [ ] First-time local DB, connection, safe query, table edit, export aur recovery ka guided journey test.
- [ ] Keyboard navigation, focus, contrast, screen reader, Hindi readability aur empty/error states verify.
- [ ] Low-RAM large grid/diagram benchmarks, responsive layouts aur existing shortcuts preserve.

## Review gate
Existing source ko modify nahi kiya. Unverified coverage ko complete nahi bolna. Owner review ke baad approved implementation scope aur tests record honge.
