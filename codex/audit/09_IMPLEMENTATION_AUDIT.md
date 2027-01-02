# 09 — Testing, limitations aur implementation verification

**Baseline commit:** `3b25d754a6f88e65465ec4d2c64c0fccdbfa579b`

**Status:** Static source evidence; runtime verification pending. Sabhi explanations Roman Hinglish mein hain.

Ye static evidence audit hai; build/run/test execution nahi hua. Test files hone ka matlab test pass nahi.

## Source-level evidence
Har row mein relevant source/declaration mile hain. Ye feature ki full implementation ya pass result ka proof nahi. Exact source pinned commit par clickable hai.

| ID | Capability / signal | Source evidence | Kya mila / limitation |
|---|---|---|---|
| 09-01 | Frontend testing | [package.json#L51](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/package.json#L51) | Vitest command declared. |
| 09-02 | Type checking | [package.json#L30](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/package.json#L30) | Vue TypeScript check command. |
| 09-03 | Architecture tests | [scripts/core-architecture.test.mjs#L42](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/scripts/core-architecture.test.mjs#L42) | Dependency boundary test case source. |
| 09-04 | Transfer architecture | [scripts/core-architecture.test.mjs#L92](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/scripts/core-architecture.test.mjs#L92) | Core transfer orchestration ownership test. |
| 09-05 | Localization test | [apps/desktop/src/i18n/__tests__/mongoCreateCollectionMessages.spec.ts#L5](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/i18n/__tests__/mongoCreateCollectionMessages.spec.ts#L5) | Mongo collection UI messages test source. |
| 09-06 | Primary key test | [apps/desktop/src/components/structure/TableStructureEditor.primaryKey.spec.ts#L3](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/components/structure/TableStructureEditor.primaryKey.spec.ts#L3) | Primary key test module excerpt checked; execution pending. |
| 09-07 | Metadata pool test | [crates/dbx-core/src/schema/plugin_metadata_tests.rs#L92](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/schema/plugin_metadata_tests.rs#L92) | Failure behavior test source. |
| 09-08 | Charset write rejection | [crates/dbx-core/src/query/mysql_data_charset_tests.rs#L100](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/query/mysql_data_charset_tests.rs#L100) | Known-write/session-change rejection test. |
| 09-09 | Backup test source | [crates/dbx-core/src/scheduled_backup/tests.rs#L7](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/scheduled_backup/tests.rs#L7) | Backup test fixture model available. |
| 09-10 | Plugin lifecycle test | [crates/dbx-plugin-runtime/src/plugins/lifecycle_tests.rs#L15](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-plugin-runtime/src/plugins/lifecycle_tests.rs#L15) | Lifecycle test package fixture. |
| 09-11 | CI workflow | [.github/workflows/ci.yml#L18](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/.github/workflows/ci.yml#L18) | CI definition read; job outcomes not checked. |
| 09-12 | Startup benchmark | [package.json#L46](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/package.json#L46) | Benchmark command declared; no measured latency or RAM. |

## Next verification checklist
- [ ] Approved test plan: unit/integration/E2E/security/accessibility/benchmark each independent; record command, environment, SHA, exit code.
- [ ] Database fixture support matrix first, then load and failure recovery tests.
- [ ] Audit manifests and runtime risks; no confirmed critical defect without reproducible evidence.
- [ ] Coverage % sirf actual coverage report se; initial read percentage source audit completion ka claim nahi.

## Review gate
Existing source ko modify nahi kiya. Unverified coverage ko complete nahi bolna. Owner review ke baad approved implementation scope aur tests record honge.

## Coverage measurement
- 8,619 original tracked files; 102 source files ke bounded excerpts (first 400 lines per file max). 28143 approximate returned line count; ye LOC nahi.
- 53 excerpts 400-line boundary tak pahunchi; 49 shorter excerpts. Full content coverage guarantee nahi.
- 2072 test/fixture-related path candidates (path pattern only, actual test case count nahi); 39 workflow files.
- Build, tests, runtime, security certification: zero runs / none.

## Read ledger
| Pinned source | Returned lines (max 400) | Blob SHA |
|---|---:|---|
| [.github/workflows/ci.yml](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/.github/workflows/ci.yml) | 400 | `834732bb12fdf62469516ec02f091ab061223a2c` |
| [apps/desktop/src/components/layout/AppSidebar.vue](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/components/layout/AppSidebar.vue) | 384 | `42397765768de300b1abd8bab28c2696f20b51d0` |
| [apps/desktop/src/components/layout/AppToolbar.vue](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/components/layout/AppToolbar.vue) | 400 | `c924b083088d9fc76f6ddaaa1d830d32e4bd7976` |
| [apps/desktop/src/components/layout/SqlEditorWorkspace.vue](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/components/layout/SqlEditorWorkspace.vue) | 400 | `8c440568493fdeb8326b7a59c50ab43d3fe8a757` |
| [apps/desktop/src/components/structure/TableStructureEditor.primaryKey.spec.ts](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/components/structure/TableStructureEditor.primaryKey.spec.ts) | 400 | `c757ce8c3e0243518f450c32d7b763113c85db8e` |
| [apps/desktop/src/components/structure/TableStructureEditor.vue](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/components/structure/TableStructureEditor.vue) | 400 | `9bd43a9a7a3c063c50a415b3bd80745a252572bd` |
| [apps/desktop/src/composables/useDataGridActions.ts](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/composables/useDataGridActions.ts) | 400 | `7710ed701c0b434eb84c017795e792b685439307` |
| [apps/desktop/src/composables/useDataGridSaveConfirmation.ts](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/composables/useDataGridSaveConfirmation.ts) | 64 | `2e956134dd7877bf9ec63f14e8308d5c3725d0d9` |
| [apps/desktop/src/i18n/__tests__/mongoCreateCollectionMessages.spec.ts](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/i18n/__tests__/mongoCreateCollectionMessages.spec.ts) | 11 | `40af9e0b0645fa0a143c9fd7b7b5a6d95c14e887` |
| [apps/desktop/src/i18n/index.ts](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/i18n/index.ts) | 173 | `8730b805cff7065d306bc5662f63b1e4ba3bc7fa` |
| [apps/desktop/src/i18n/localePreference.ts](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/i18n/localePreference.ts) | 5 | `c790b474183d6ce9c8e367dec94d8d568ffa96bd` |
| [apps/desktop/src/lib/backend/api.ts](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/lib/backend/api.ts) | 400 | `a0582f86f27de040aafe4a03b31511ee66fcf8d8` |
| [apps/desktop/src/lib/backend/configCrypto.ts](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/lib/backend/configCrypto.ts) | 102 | `88711cdfa4afaa695e6fc645c60160446af48b8d` |
| [apps/desktop/src/lib/backend/platform.ts](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/lib/backend/platform.ts) | 17 | `4a50009c595539fff3eec43d7ce15f51521ef3ed` |
| [apps/desktop/src/lib/backup/scheduledDatabaseBackup.ts](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/lib/backup/scheduledDatabaseBackup.ts) | 400 | `6a7a9471bb67504a5d11b22d649a55ef60619002` |
| [apps/desktop/src/lib/connection/connectionConfigTransfer.spec.ts](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/lib/connection/connectionConfigTransfer.spec.ts) | 270 | `9ace1546562852a48321f3affd9bbcdb5b389d54` |
| [apps/desktop/src/lib/connection/connectionConfigTransfer.ts](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/lib/connection/connectionConfigTransfer.ts) | 304 | `09f763d3dded16c4a6b20cfc715508da5ee9345f` |
| [apps/desktop/src/lib/connection/connectionHealth.ts](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/lib/connection/connectionHealth.ts) | 152 | `16b6382edb5ac3542933a9535d1f78076829e643` |
| [apps/desktop/src/lib/connection/connectionStringRedaction.ts](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/lib/connection/connectionStringRedaction.ts) | 29 | `0af6d3304c79afd842514e4b026030bd54ef47ca` |
| [apps/desktop/src/lib/connection/credentialSanitizer.ts](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/lib/connection/credentialSanitizer.ts) | 45 | `ca4ec83d62dd2fe3a6ac1bebc5c6a60d086394a5` |
| [apps/desktop/src/lib/diagram/erDiagram.ts](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/lib/diagram/erDiagram.ts) | 400 | `fe1154e1762a25b90904787d8140bee8c85f00c4` |
| [apps/desktop/src/lib/diagram/fieldLineage.ts](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/lib/diagram/fieldLineage.ts) | 213 | `5be576fbb130d4124a12171d3b31403f3e94158d` |
| [apps/desktop/src/main.ts](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/main.ts) | 143 | `7c8ee4430aaef4c56681714d389fdfb3f539986d` |
| [Cargo.toml](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/Cargo.toml) | 71 | `33756e86ae99a70bbe9fc7e088970e182d43a26a` |
| [crates/dbx-ai-provider/src/lib.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-ai-provider/src/lib.rs) | 18 | `4c1c67c2eaca01e0f03528b616039002498429f9` |
| [crates/dbx-cli/src/main.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-cli/src/main.rs) | 400 | `c785fd15d459af562053e5bc230acbde408818c9` |
| [crates/dbx-core/src/admin/mod.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/admin/mod.rs) | 6 | `9277e5960d743765e5fb02d677bd34972f249b43` |
| [crates/dbx-core/src/admin/mq/service.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/admin/mq/service.rs) | 400 | `2a296e6628b6da01b357652a586fa058a1fce7ab` |
| [crates/dbx-core/src/admin/mqtt/service.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/admin/mqtt/service.rs) | 76 | `a1ac1818dfc9eb17432224c695c82adf804ba369` |
| [crates/dbx-core/src/ai/agent_loop.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/ai/agent_loop.rs) | 400 | `1fcaa6e5abf4ab3c28291154b6e0b67a627f5d56` |
| [crates/dbx-core/src/ai/agent_tools.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/ai/agent_tools.rs) | 400 | `276d188dd9d3377de20983d0fb2bea56ead0ad00` |
| [crates/dbx-core/src/ai/mcp_access.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/ai/mcp_access.rs) | 400 | `f75212132bb8cf1f6b1d6bae02d8e56a303d2e90` |
| [crates/dbx-core/src/ai/mcp_catalog.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/ai/mcp_catalog.rs) | 400 | `227c2fbb65ad7b165247047d637bf95db8fba0fb` |
| [crates/dbx-core/src/ai/mcp_policy.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/ai/mcp_policy.rs) | 400 | `c502132c62db2fd58c7210d6fabc3f84c777d28b` |
| [crates/dbx-core/src/ai/tool_approval.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/ai/tool_approval.rs) | 158 | `4e2683bb4d3bc4d666af125e085d41b1c5153a08` |
| [crates/dbx-core/src/connection/connection_secrets.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/connection/connection_secrets.rs) | 400 | `f018273cfe2217d7e19f91f4a4af250c13254472` |
| [crates/dbx-core/src/connection/driver_runtime.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/connection/driver_runtime.rs) | 378 | `c4e0c6afc95e9451ed278f18dc6c4984514d82b1` |
| [crates/dbx-core/src/connection/mod.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/connection/mod.rs) | 400 | `e79a7a4eb9f903cc72d6727403046b3079ee0db2` |
| [crates/dbx-core/src/connection/session_credentials.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/connection/session_credentials.rs) | 400 | `a911655a064368b3d9797dda2527dc7d9c021b94` |
| [crates/dbx-core/src/data/csv_export.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/data/csv_export.rs) | 400 | `823eb457af56b5c83774f39d1d6f60c1fc4910ef` |
| [crates/dbx-core/src/data/data_compare.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/data/data_compare.rs) | 400 | `e2874adf6481cd860717f7a9285ac2ac9c1b8468` |
| [crates/dbx-core/src/data/database_export.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/data/database_export.rs) | 400 | `b00cc7506588f84711b1d59d7e4d5cf45a225dc4` |
| [crates/dbx-core/src/data/mod.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/data/mod.rs) | 59 | `61049d968271021f8fcbc87ad34b05d6f39962ab` |
| [crates/dbx-core/src/data/script_generator.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/data/script_generator.rs) | 400 | `a9f6fe2651c7de6454bfc68407538196361868af` |
| [crates/dbx-core/src/data/sql_file_import.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/data/sql_file_import.rs) | 400 | `445beebc379b3df4fca154282bd248fba782e7cc` |
| [crates/dbx-core/src/data/sqlite_backup.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/data/sqlite_backup.rs) | 223 | `78905184c9b1f0bd2988d0c746df5415dbc8b039` |
| [crates/dbx-core/src/data/table_import.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/data/table_import.rs) | 400 | `175ac335f4caaf78a5bffde1f8b9d3cf50c33c42` |
| [crates/dbx-core/src/data/transfer.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/data/transfer.rs) | 400 | `ee1954eaa7ce264590adeb2b6091f6f42af94243` |
| [crates/dbx-core/src/lib.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/lib.rs) | 143 | `8b4f0ecf0f3d419b1c2bacb3487a58670782227a` |
| [crates/dbx-core/src/query/document_ops.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/query/document_ops.rs) | 400 | `18c06c5f323327b4f28e8d176d17acdeb6f8f422` |
| [crates/dbx-core/src/query/mod.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/query/mod.rs) | 400 | `72c6f9a8e3523d2877f074b25ccd286d945574c5` |
| [crates/dbx-core/src/query/mongo_ops.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/query/mongo_ops.rs) | 400 | `88690824be6d4d064145faf154a540497281ae2f` |
| [crates/dbx-core/src/query/mysql_data_charset_tests.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/query/mysql_data_charset_tests.rs) | 394 | `256ba50b5ed6c648ac2774cfa6b79e56cc1c5ee5` |
| [crates/dbx-core/src/query/pl_debug.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/query/pl_debug.rs) | 400 | `275662487a65885bc48bc252207fd7e03edf9c88` |
| [crates/dbx-core/src/query/query_cancel.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/query/query_cancel.rs) | 400 | `b4d21f3dedceda07c3c31f6ad906fa726a2e8554` |
| [crates/dbx-core/src/query/read_only_gate.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/query/read_only_gate.rs) | 176 | `e999a70220e01b61c035111221d80d386c1767a2` |
| [crates/dbx-core/src/query/redis_ops.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/query/redis_ops.rs) | 400 | `55ceb008a1773b517121272b0a736a88a1641fec` |
| [crates/dbx-core/src/query/two_phase_commit.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/query/two_phase_commit.rs) | 400 | `fa3a0d4df4211b17314ac23df1d214e2af25a6f8` |
| [crates/dbx-core/src/safety/production_safety.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/safety/production_safety.rs) | 400 | `09247e1d5ef2938152bdd4cb53f22f1b7942919b` |
| [crates/dbx-core/src/safety/write_unlock.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/safety/write_unlock.rs) | 224 | `1917611f82917e52a5a16008163cfbf5c0905f8c` |
| [crates/dbx-core/src/scheduled_backup/engine.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/scheduled_backup/engine.rs) | 400 | `7e4eda9427e32e0bf269ef035a6d380e0afd5930` |
| [crates/dbx-core/src/scheduled_backup/models.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/scheduled_backup/models.rs) | 333 | `6777000ffd6112503ad2566142ac38d1fe16db64` |
| [crates/dbx-core/src/scheduled_backup/service.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/scheduled_backup/service.rs) | 320 | `2b0de89943a1640acdd564fe52b4258ffdf21997` |
| [crates/dbx-core/src/scheduled_backup/tests.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/scheduled_backup/tests.rs) | 400 | `bcf9a1e817adc3b1c95c8228f4da19a3ef435245` |
| [crates/dbx-core/src/schema/metadata_batch.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/schema/metadata_batch.rs) | 213 | `3b54d54d245572fc493873cee8fc13316f6905f9` |
| [crates/dbx-core/src/schema/mod.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/schema/mod.rs) | 400 | `efcfc06c18f8442c0ec366edaa5b2c482a249d0a` |
| [crates/dbx-core/src/schema/plugin_metadata_tests.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/schema/plugin_metadata_tests.rs) | 325 | `422baf00b266b02b7ed2fa12e5ac502ca931704c` |
| [crates/dbx-core/src/schema/table_structure_sql.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/schema/table_structure_sql.rs) | 4 | `aeaa08cbdf7afa90386f977fd1f5059f5a699d31` |
| [crates/dbx-core/src/schema/table_structure_sql/sqlite_rebuild.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/schema/table_structure_sql/sqlite_rebuild.rs) | 400 | `c2e4e7d889e63d3d7dbd1cf83483ca3aea28277d` |
| [crates/dbx-driver-mongodb/src/lib.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-driver-mongodb/src/lib.rs) | 9 | `c808b148a0c1866753b4eeb6a37f7574e751c2b9` |
| [crates/dbx-driver-mysql/src/lib.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-driver-mysql/src/lib.rs) | 18 | `0578a73fd6fbfd8956157ea4ba847af5f65fc83d` |
| [crates/dbx-driver-postgres/src/lib.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-driver-postgres/src/lib.rs) | 13 | `763938a79cc05787730a4af88541f52494f745c6` |
| [crates/dbx-driver-redis/src/lib.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-driver-redis/src/lib.rs) | 400 | `c7f0264ca5d24908158203c94d8a46c352fcd9a5` |
| [crates/dbx-driver-support/src/http_tunnel.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-driver-support/src/http_tunnel.rs) | 400 | `6486cc18c961435d271340eef629e3f410fc3ec5` |
| [crates/dbx-driver-support/src/ssh_host_key.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-driver-support/src/ssh_host_key.rs) | 186 | `1c9f3509ff5e273097bf4a355606f7725212e80d` |
| [crates/dbx-drivers/src/lib.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-drivers/src/lib.rs) | 20 | `d2e5721bbbe7c1064c177f3501fa2a36cf881402` |
| [crates/dbx-mcp/src/lib.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-mcp/src/lib.rs) | 28 | `f17ab31e4c80848f42c189ec7935026a866233b9` |
| [crates/dbx-mcp/src/main.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-mcp/src/main.rs) | 118 | `bfb30cf221d4c61d9af63b46e96de9aa30c69938` |
| [crates/dbx-mcp/src/server.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-mcp/src/server.rs) | 400 | `d6a808d30778925eddbd5d9d1e86441ca3251a65` |
| [crates/dbx-plugin-runtime/src/plugins/filesystem.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-plugin-runtime/src/plugins/filesystem.rs) | 400 | `0a2d907e0d0da9bcace3844055b9d965049336aa` |
| [crates/dbx-plugin-runtime/src/plugins/host.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-plugin-runtime/src/plugins/host.rs) | 400 | `96e3ec112d4b684b5b048988460b5735204bd020` |
| [crates/dbx-plugin-runtime/src/plugins/installer.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-plugin-runtime/src/plugins/installer.rs) | 400 | `3ae480561811f92062d2cb81a8a5b25489e5dbf0` |
| [crates/dbx-plugin-runtime/src/plugins/lifecycle_tests.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-plugin-runtime/src/plugins/lifecycle_tests.rs) | 330 | `67c89d34b1628f18631f1f9197d269beb0df7a9c` |
| [crates/dbx-plugin-runtime/src/plugins/manifest.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-plugin-runtime/src/plugins/manifest.rs) | 400 | `7b148561222bc08e2d36f42ef1c2032339dd5525` |
| [crates/dbx-plugin-runtime/src/plugins/marketplace.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-plugin-runtime/src/plugins/marketplace.rs) | 400 | `b20a405dab5a45c63927e7d0cae375d0177da7da` |
| [crates/dbx-plugin-runtime/src/plugins/runtime.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-plugin-runtime/src/plugins/runtime.rs) | 400 | `c3cea024401c71332f768048b9ff027008a8c844` |
| [crates/dbx-sql-core/src/lib.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-sql-core/src/lib.rs) | 24 | `cf026d6d6fc0280a5bbed4999263ef322785557b` |
| [crates/dbx-sql/src/lib.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-sql/src/lib.rs) | 18 | `97c68d6627b301ac5a64b72b6721ae96ab4a6a32` |
| [crates/dbx-web/src/auth.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-web/src/auth.rs) | 400 | `7f5caeac052e0f66aacf5579fdedee61d3538aeb` |
| [crates/dbx-web/src/main.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-web/src/main.rs) | 400 | `aa2945d55360ba5591b4aad6d5f7428ab64fcdd7` |
| [crates/dbx-web/src/routes/cloud_sync.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-web/src/routes/cloud_sync.rs) | 400 | `2a29b9caf1b7de6b3ac8bad0170d3e91d7b1f51d` |
| [crates/dbx-web/src/routes/migration.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-web/src/routes/migration.rs) | 71 | `c54fc6f2f161728d856817284c902766f7c0c6f2` |
| [crates/dbx-web/src/routes/mod.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-web/src/routes/mod.rs) | 56 | `c6d9f4a2571313ed23be1022732b6a96eb598f38` |
| [crates/dbx-web/src/routes/query.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-web/src/routes/query.rs) | 400 | `16c5873a3f33cda7f7ad4a007ef083b9d072f847` |
| [crates/dbx-web/src/routes/schema_diff.rs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-web/src/routes/schema_diff.rs) | 227 | `24a945799600d715c44d013509d98317c21f5bba` |
| [LICENSE](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/LICENSE) | 201 | `261eeb9e9f8b2b4b0d119366dda99c6fd7d35c64` |
| [NOTICE](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/NOTICE) | 52 | `04cb4445bda0bdb9e1924babb56c89b99cd70322` |
| [package.json](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/package.json) | 176 | `15e7c195de03d041c744b85bb78b7d90d6576230` |
| [plugins/manifest.schema.json](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/plugins/manifest.schema.json) | 400 | `5e2955d821dcea7e6398974be1b4082b377c0502` |
| [plugins/README.md](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/plugins/README.md) | 400 | `2b774beac3b5b0a4ccdc16a87adaa54494fc778e` |
| [scripts/core-architecture.test.mjs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/scripts/core-architecture.test.mjs) | 215 | `ef724c1ae47a6d647d35fa209b7d256510cc3d0e` |
| [scripts/run-check.mjs](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/scripts/run-check.mjs) | 148 | `20eff890f2434b3e0d519d342f245c1ad8fe5aa0` |
