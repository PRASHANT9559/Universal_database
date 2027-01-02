# Universal Database mein kaun se features hain?

`codex/workspace` par [Offline Project Studio](https://github.com/PRASHANT9559/Universal_database/commit/d58ab5c3c20ebe29ae4490a73691e22ff22e06a8) aur [Migration Planner](https://github.com/PRASHANT9559/Universal_database/commit/fc6c9b55562207d7aa5111e75b1ce47d13da640c) ke baad ki sthiti.

**4 naye features ka pehla version add hua hai aur 1 purane feature mein sudhaar hua hai.** Is tarah 8 approved feature groups mein se 5 ka code branch par hai. Baaki 3 par kaam shuru hona hai.

## 4 naye features

Welcome Screen se **Project Studio** kholkar offline draft par kaam kar sakte hain.

| ID aur feature | Abhi kya kar sakte hain | Kya baaki hai |
|---|---|---|
| F-001 · No-Code Project Wizard | SQLite, PostgreSQL ya MySQL chun kar 4 starter templates se schema banana, tables, columns aur foreign keys edit karna, SQL ya JSON export karna | Import aur live database par script chalana |
| F-002 · Visual Query Builder | Draft table ke columns chun kar SELECT query banana, ek parameterized filter, sorting aur row limit lagana | Joins, live schema aur query execution |
| F-005 · REST API / SDK Generator | Read-only API ka OpenAPI 3.1 contract export karna | Server aur SDK generate karna, authentication implement karna |
| F-006 · Data Quality Rules | Missing values, duplicates aur orphan foreign keys dhoondhne ke liye read-only SQL export karna | Live results aur report screen |

## 1 existing feature mein sudhaar

**F-004 · Schema Change History and Migration Planner** — Schema comparison pehle se tha. Ab ek session mein 10 tak draft snapshots rakh sakte hain. Baseline se compare karke nayi tables aur bina extra constraints wale nullable columns ka migration SQL preview aur export kar sakte hain. Rename ya removal jaise unsafe changes par export rukta hai. Restart ke baad history save nahi hoti. Auto-apply aur rollback bhi available nahi hain.

## 3 approved improvements abhi queue mein hain

- **F-003 · Database Workspace Profiles** — Development, test aur production ke liye alag profiles.
- **F-007 · Workflow Builder and Automation** — Existing scheduler ke saath multi-step workflows.
- **F-008 · AI Guided Database Wizard** — AI ki madad se step-by-step database setup.

## Pehle se maujood features

| Area | Source code mein kya mila |
|---|---|
| Connections aur drivers | Connection groups, pooling, health checks, HTTP tunnel, driver monitoring aur restart, MySQL, PostgreSQL, MongoDB aur Redis support |
| Database design | Table structure editor, live aur draft ER diagrams, field lineage, schema diff aur sync SQL, SQLite DDL preview aur apply |
| SQL aur data browsing | SQL editor, query tabs, history, snippets, running query tracker, data grid, MongoDB collections, Redis key scan, PL debugging |
| Data management | CSV aur database export, SQL file import, table import planning, data comparison, cross-engine transfer aur two-phase transactions |
| Developer tools | Test data generator, 15 formats mein model generation, custom templates, query charts, result statistics, session diagnostics aur Dolt version control |
| AI aur automation | AI agents, tool approvals, MCP catalog aur access controls, CLI queries aur task scheduling |
| Security | Read-only mode, production protection, timed write unlock, encrypted configuration, SSH host key checks aur Web login |
| Backup aur sync | Scheduled backups, SQLite backup aur restore, cloud configuration sync aur migration status |
| Integrations aur UI | Web API, plugin permissions aur signatures, marketplace, MQ console, MQTT publish/subscribe, language switching aur responsive toolbar |

## Ginti aur testing

[Purane audit](audit/10_MASTER_FEATURE_MATRIX.md) mein 93 alag source entries hain. Inmein build tools aur license bhi shamil hain, isliye existing product features ka exact total abhi confirm nahi hai.

[Feature register](features/FEATURE_MATRIX.md) ke mutabik standalone SQLite checks aur OpenAPI structure checks hue hain. **5 mein se 0 feature groups ki poori app mein testing complete hui hai.** Vue build aur live PostgreSQL/MySQL testing baaki hai.

## Welcome Screen par mode selection

Upar ki ginti F-001 se F-008 tak ki hai. Mode selector ek alag UI update hai. Intro aur workspace dono layouts mein teen options hain.

- **Beginner** se Project Studio khulta hai aur AI simple steps ko priority deta hai.
- **Developer** mein Project Studio aur SQL query shortcut milte hain. Query available na ho to connection banane ka option hai.
- **Enterprise** mein backup settings aur new connection shortcuts hain. AI ke liye monitoring, risk aur recovery ki guidance hai.

Mode select karne par shortcuts dikhte hain. AI button panel kholta hai. Agli request ke system prompt mein selected mode ki guidance judti hai. Selection local storage mein save hota hai. Permissions aur approval rules same rehte hain. Dedicated monitoring dashboard aur poora AI wizard is update ka hissa nahi hain.

[Welcome UI](../apps/desktop/src/components/layout/WorkModePicker.vue) · [Mode preference](../apps/desktop/src/lib/workMode.ts) · [Agent request](../apps/desktop/src/lib/ai/ai.ts)

Vue SFC compilation, TypeScript syntax aur standalone mode checks pass hue. Dono layouts mein shortcuts, restart ke baad selection aur live AI replies ka app-level test pending hai.

## Installation ke chaar options

[Installation menu](../scripts/install-mode.mjs) ko repo root se `node scripts/install-mode.mjs` ke saath chalao. [Setup guide](../deploy/INSTALL.md) mein password, SSH tunnel aur client restart ke steps hain.

1. **Desktop** — Local database tools ke saath native app ka installer build hota hai.
2. **VPS backend only** — Docker mein sirf dbx-web API aur uski runtime dependencies aati hain. Laptop se option 4 use karo.
3. **VPS backend + Web UI** — Usi server ke saath frontend files bhi milti hain. Browser laptop par UI render karta hai.
4. **Client only** — Laptop par local browser UI aur API proxy chalte hain. Remote backend ke liye SSH tunnel ya trusted HTTPS URL use karo.

Ye installation choices hain. Beginner, Developer aur Enterprise UI ki alag preferences hain. VPS ki RAM savings abhi measure nahi hui hain.

Installation checks mein pnpm 10.34.7 ke saath frontend production build, installer tests, dono Compose configurations aur BuildKit checks pass hue. Built UI ko local mock API se check kiya. Native desktop bundle, full Docker image build aur live VPS login abhi verify nahi hue.

## Dashboard par database switches

Welcome ke intro aur workspace layouts mein [Database switches](../apps/desktop/src/components/layout/DatabaseSwitches.vue) milte hain. Pehli baar sab connection types OFF hain. Search karke ON karo, phir saved connection kholo ya naya banao. [Local preference](../apps/desktop/src/lib/connection/databaseActivation.ts) mein sirf enabled type IDs save hoti hain.

OFF par app ke connect, reconnect aur connection test requests rukte hain. Active ya connecting sessions ko pehle disconnect karo. Saved config aur database data preserve hote hain. Ye client preference hai. Doosre clients, direct API, background jobs aur server processes par global control nahi hai. RAM savings measure nahi hui hain.

89 types ke liye production frontend build aur dashboard, reconnect aur password reset ke 22 tests pass hue. Live database test pending hai.
