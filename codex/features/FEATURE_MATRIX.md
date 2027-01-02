# Feature Register aur Implementation Matrix

**Status:** Owner ne F-001–F-008 ko ek saath approve kiya. Batch 01 aur Batch 02 implementation branch par hain; full application runtime verification pending. Baar-baar approval nahi poochhna hai.

| Metric | State |
|---|---|
| Unique static evidence entries | 93 (actual product feature count nahi) |
| Fully verified existing feature total | Unverified |
| Approved feature groups | 8 |
| Feature groups with initial implementation | 5 (F-001, F-002, F-004, F-005, F-006; limited scope) |
| Full application runtime-verified feature groups | 0; standalone core SQL checks executed |

Existing inventory: [10_MASTER_FEATURE_MATRIX.md](../audit/10_MASTER_FEATURE_MATRIX.md). Main review: [MASTER_REPORT.md](../audit/MASTER_REPORT.md).

## Broader discussion areas (scope according to approved register)
| Area | Status |
|---|---|
| Beginner/Developer/Enterprise UX | [Welcome selector aur AI guidance](../FEATURE_SUMMARY.md) implemented, app testing pending |
| English-first / Hindi localization | Proposed, key parity pending |
| No-code industry templates | Proposed, audit pending |
| Public API / SDK generation | Proposed, boundary audit pending |
| Security / backup / recovery improvements | Proposed, runtime validation pending |
| AI & automation enhancements | Proposed, capability audit pending |
| Monitoring / analytics | Proposed, benchmarks pending |
| Testing & production release | Proposed, scope pending |

## Approved implementation register
| ID | Name | Existing/new/improvement | Source evidence | Owner approval | Implementation status | Test evidence |
|---|---|---|---|---|---|---|
| F-001 | No-Code Project Wizard + starter templates | New offline builder | [Core](../../apps/desktop/src/lib/projectStudio/projectStudio.ts), [UI](../../apps/desktop/src/components/projectStudio/ProjectStudioDialog.vue) | Approved | Initial UI/core: 3 engines, 4 templates, editable tables/columns/FKs, SQL/JSON export; live execute and import not implemented | Standalone SQLite DDL/constraints executed; full Vue build pending |
| F-002 | Visual Query Builder | New draft-table SELECT builder | [Core](../../apps/desktop/src/lib/projectStudio/projectStudio.ts), [UI](../../apps/desktop/src/components/projectStudio/ProjectStudioDialog.vue) | Approved | Initial: column selection, one parameterized filter, sort and bounded row limit; joins/live DB schema/execute pending | SQLite prepared query executed, invalid columns/limit and injection checks passed |
| F-003 | Database Workspace Profiles | Improvement | Existing grouping/safety | Approved | Queued | Pending |
| F-004 | Schema Change History and Migration Planner | Improvement | Project Studio draft comparison | Approved | Partial: 10 in-session snapshots, additive migration SQL, destructive/unsafe changes block export; durable/live history pending | SQLite migration preserved rows and FK; 5 unsafe cases blocked |
| F-005 | REST API / SDK generator | New | [Core](../../apps/desktop/src/lib/projectStudio/projectStudio.ts), [UI](../../apps/desktop/src/components/projectStudio/ProjectStudioDialog.vue) | Approved | Partial: read-only OpenAPI 3.1 contract export only; no generated server, auth implementation or SDK yet | Contract structure checked |
| F-006 | Data Quality Rules and report | New | [Core](../../apps/desktop/src/lib/projectStudio/projectStudio.ts), [UI](../../apps/desktop/src/components/projectStudio/ProjectStudioDialog.vue) | Approved | Partial: required, unique, orphan FK read-only SQL export; live results/report UI pending | 23 generated checks executed on SQLite fixture, expected violations verified |
| F-007 | Workflow Builder and Automation | Improvement | Existing scheduler | Approved | Queued | Pending |
| F-008 | AI Guided Database Wizard | Improvement | Existing AI/MCP approval | Approved | Queued | Pending |

Approved register update: acceptance criteria, tests aur implementation details neeche Batch 01 mein recorded hain. Source signal ko completed implementation mat bolo.

## Feature-first priority decision — 2027-01-01
Owner ne language normalization apne PC/local LLM ke liye defer kiya. Full compilation, integration/real database testing aur performance benchmarking local PC par honge. Online work ka main focus useful feature development aur existing facilities ka reuse hai. Har online change ke saath available static checks, reviewed diff aur basic feature-level test design preserve honge; runtime pass claim nahi karna.

### Focused source recheck
Baseline `bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8`. Recursive tree + 16 targeted bounded source excerpts check kiye. Existing:
- [Welcome screen](https://github.com/PRASHANT9559/Universal_database/blob/bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8/apps/desktop/src/components/layout/WelcomeScreen.vue): connection, query, history, configuration imports, settings actions.
- [Model renderer registry](https://github.com/PRASHANT9559/Universal_database/blob/bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8/apps/desktop/src/lib/model/modelRendererRegistry.ts): 15 formats (TypeScript, Zod, Yup, Joi, Pydantic, Python dataclass, Go, Rust, Kotlin, Swift, Dart, Java, C#, PHP, Ruby); [custom model templates](https://github.com/PRASHANT9559/Universal_database/blob/bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8/apps/desktop/src/lib/model/modelTemplates.ts).
- [Data generator](https://github.com/PRASHANT9559/Universal_database/blob/bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8/apps/desktop/src/components/generate/DataGenerateDialog.vue), [ER draft table dialog](https://github.com/PRASHANT9559/Universal_database/blob/bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8/apps/desktop/src/components/diagram/CreateDraftTableDialog.vue), [SQL snippets](https://github.com/PRASHANT9559/Universal_database/blob/bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8/apps/desktop/src/lib/sql/sqlSnippetTemplates.ts), [query charts](https://github.com/PRASHANT9559/Universal_database/blob/bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8/apps/desktop/src/components/chart/QueryChart.vue), [result statistics](https://github.com/PRASHANT9559/Universal_database/blob/bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8/apps/desktop/src/components/grid/DataGridResultStatisticsDialog.vue), [Dolt-specific version controls](https://github.com/PRASHANT9559/Universal_database/blob/bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8/apps/desktop/src/components/dolt/DoltVersionControl.vue).
- [Session diagnostics](https://github.com/PRASHANT9559/Universal_database/blob/bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8/apps/desktop/src/components/admin/SessionDiagnostics.vue), [Web auth](https://github.com/PRASHANT9559/Universal_database/blob/bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8/crates/dbx-web/src/auth.rs), backup and native scheduler signals. In features ko duplicate nahi karna.
- Tree filename scan mein visual-query-builder / public API-generator specific paths nahi mile; ye missing capability ka conclusive proof nahi. Implementation se pehle targeted full flow trace karna.

### Approved implementation order (blanket owner approval received)
| ID | Proposed feature | Reuse / approach | Priority |
|---|---|---|---|
| F-001 | Database Project Wizard + offline industry schema templates | Welcome UI, existing diagram draft/model/SQL and schema preview tools | First |
| F-002 | Visual Query Builder, SQL preview with parameter values | Existing SQL dialect, editor, connection and execution pipeline | Second |
| F-003 | Database Workspace Profiles: development/test/production | Existing connection groups and production safety | Third |
| F-004 | Schema Change History and migration planner | Existing schema diff/SQL renderer; no universal rollback promise | Later |
| F-005 | API/SDK scaffold generator (local export only initially) | Existing 15-format model renderer; explicit supported stack and parameterized SQL | Later |
| F-006 | Data Quality Rules and issue report | Existing data comparison/statistics; non-destructive checks | Later |
| F-007 | Workflow builder / task automation | Existing scheduler and permission gates | Later |
| F-008 | AI guided database wizard | Existing AI agent/MCP/tool-approval; optional provider | Later |

First feature proposal F-001: select SQLite/PostgreSQL/MySQL engine as supported subset, select starter/blank template, customize table/relations, validate and preview DDL, save/export script locally or execute only after confirmation on selected target; no auto-connected external server. Domain templates Gym, Shop, School initial candidates. Owner approval received; starter template schemas are engineering examples, not production-ready industry certifications.


## Batch 01 — Offline Project Studio
- Entry point: Welcome Screen ke intro aur workspace shortcuts. Existing Tauri/Vue UI aur saveTextFile/copyToClipboard reuse kiye. New English message namespace fallback; external model, API provider ya server ki zaroorat nahi.
- Actual standalone verification: Node 24 standalone TS, 23 schema/query checks including SQLite DDL/foreign-key/order/parameter execution, injection-like input separated. PostgreSQL/MySQL generated SQL text only (live database nahi). API contract structure and 23 SQLite quality queries executed on isolated fixture (required/duplicate/orphan counts checked). Vitest spec added, actual full repo Vitest/Vue build pending due unavailable dependencies. No production data used.
- Limits: draft-only schema; single-column PK, no cycles except self-reference, fixed column types, no automatic IDs, exports only. API contract draft, not runnable backend; quality SQL read-only and no live report. No queries auto-execute from the UI. Full build and integration testing PC par pending; branch main mein merge nahi till UI verification feasible.
- F-003/007/008 queue mein approved hain. F-002/005/006 remaining scope continue without repeated approval; no claims of completion until actual evidence.

## Batch 02 — Draft migration planner
- Studio mein valid draft baseline capture karke current draft compare kar sakte hain. Maximum 10 temporary snapshots; app restart par history save nahi hoti.
- Nullable unconstrained columns aur dependency-ordered new tables ka DDL preview/export hota hai. Rename, removal, changed existing columns, dialect mismatch aur constrained/non-null additions pura script block karte hain. Real DB schema verify karna user ki zimmedari hai; auto-apply/rollback nahi.
- Standalone SQLite fixture mein migration ke baad existing row preserve hui, new FK enforce hua. Five unsafe mixed changes aur no-op cases checked; pehle batch ki core checks rerun pass. Full UI build aur PostgreSQL/MySQL live validation pending.
