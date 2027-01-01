# Feature Register aur Implementation Matrix

**Status:** Existing source capability discovery initial checkpoint. Abhi naye product feature ka implementation approved nahi hai.

| Metric | State |
|---|---|
| Unique static evidence entries | 93 (actual product feature count nahi) |
| Fully verified existing feature total | Unverified |
| Approved new features | 0 |
| Implemented new features | 0 |
| Runtime-verified new features | 0 |

Existing inventory: [10_MASTER_FEATURE_MATRIX.md](../audit/10_MASTER_FEATURE_MATRIX.md). Main review: [MASTER_REPORT.md](../audit/MASTER_REPORT.md).

## Discussed proposal areas (abhi approved nahi)
| Area | Status |
|---|---|
| Beginner/Developer/Enterprise UX | Proposed, audit pending |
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

Koi approved feature row abhi nahi. Specific feature ka decision hone par ID, acceptance criteria, source paths, test aur status record karo. Source signal ko completed implementation mat bolo.

## Feature-first priority decision — 2027-01-01
Owner ne language normalization apne PC/local LLM ke liye defer kiya. Full compilation, integration/real database testing aur performance benchmarking local PC par honge. Online work ka main focus useful feature development aur existing facilities ka reuse hai. Har online change ke saath available static checks, reviewed diff aur basic feature-level test design preserve honge; runtime pass claim nahi karna.

### Focused source recheck
Baseline `bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8`. Recursive tree + 16 targeted bounded source excerpts check kiye. Existing:
- [Welcome screen](https://github.com/PRASHANT9559/Universal_database/blob/bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8/apps/desktop/src/components/layout/WelcomeScreen.vue): connection, query, history, configuration imports, settings actions.
- [Model renderer registry](https://github.com/PRASHANT9559/Universal_database/blob/bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8/apps/desktop/src/lib/model/modelRendererRegistry.ts): 15 formats (TypeScript, Zod, Yup, Joi, Pydantic, Python dataclass, Go, Rust, Kotlin, Swift, Dart, Java, C#, PHP, Ruby); [custom model templates](https://github.com/PRASHANT9559/Universal_database/blob/bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8/apps/desktop/src/lib/model/modelTemplates.ts).
- [Data generator](https://github.com/PRASHANT9559/Universal_database/blob/bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8/apps/desktop/src/components/generate/DataGenerateDialog.vue), [ER draft table dialog](https://github.com/PRASHANT9559/Universal_database/blob/bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8/apps/desktop/src/components/diagram/CreateDraftTableDialog.vue), [SQL snippets](https://github.com/PRASHANT9559/Universal_database/blob/bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8/apps/desktop/src/lib/sql/sqlSnippetTemplates.ts), [query charts](https://github.com/PRASHANT9559/Universal_database/blob/bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8/apps/desktop/src/components/chart/QueryChart.vue), [result statistics](https://github.com/PRASHANT9559/Universal_database/blob/bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8/apps/desktop/src/components/grid/DataGridResultStatisticsDialog.vue), [Dolt-specific version controls](https://github.com/PRASHANT9559/Universal_database/blob/bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8/apps/desktop/src/components/dolt/DoltVersionControl.vue).
- [Session diagnostics](https://github.com/PRASHANT9559/Universal_database/blob/bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8/apps/desktop/src/components/admin/SessionDiagnostics.vue), [Web auth](https://github.com/PRASHANT9559/Universal_database/blob/bf6c9212b60e7b5ad73b5d5b5532ec6a2c8395e8/crates/dbx-web/src/auth.rs), backup and native scheduler signals. In features ko duplicate nahi karna.
- Tree filename scan mein visual-query-builder / public API-generator specific paths nahi mile; ye missing capability ka conclusive proof nahi. Implementation se pehle targeted full flow trace karna.

### Proposed implementation order (specific scope approval pending)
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

First feature proposal F-001: select SQLite/PostgreSQL/MySQL engine as supported subset, select starter/blank template, customize table/relations, validate and preview DDL, save/export script locally or execute only after confirmation on selected target; no auto-connected external server. Domain templates Gym, Shop, School initial candidates. Exact scope and schema approval pending. Proposed items are not yet approved implementation rows.
