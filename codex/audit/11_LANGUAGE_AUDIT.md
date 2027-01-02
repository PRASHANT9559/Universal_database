# 11 — Chinese Language Audit aur English Normalization (Batch 01)

**Owner approval:** Phase 01 approved. Report Roman Hinglish mein, translated source/documentation English mein.  
**Audit baseline:** `0418813b25f13988203d922187f659fc9a5eb066` (codex/workspace).

## Scope aur method
- Recursive Git tree complete tha: 8,631 tracked files before batch; 0 paths mein Han characters. Filename scan content audit nahi hai.
- 60 files i18n/locales path mein; 16 zh-identified paths (docs, locale files aur images); ye intentional language support ho sakti hai, isliye delete nahi kiya.
- Git clone TLS verification fail hua; certificate bypass nahi kiya. Secure GitHub connector se 61 selected complete text files read kiye. Har returned UTF-8 byte length tree blob size se match hui. Selection tooling, docs, UI helpers, Rust core aur i18n ke targeted samples thi; all repository content scan nahi hua.
- Han regex U+3400–U+9FFF aur U+F900–U+FAFF; Japanese/Korean Han, Chinese fixtures aur intentional locale strings bhi hit ho sakte hain. 6 GitHub search terms ne results nahi diye, isse absence prove nahi hoti.
- 61 selected files mein 12 files, 165 Han-containing lines mile. 6 files mein 73 lines English translate; selected content ke 92 Han-containing lines deliberately untouched / pending review. Counts lines ke hain, words/characters/features ke nahi.

## Batch 01 diffs
| File | Han lines before | Translated lines | Han lines after |
|---|---:|---:|---:|
| `.cnb.yml` | 18 | 15 | 3 |
| `.ide/Dockerfile` | 11 | 11 | 0 |
| `.ide/rust.md` | 23 | 23 | 0 |
| `crates/dbx-core/src/admin/mq/README.md` | 18 | 18 | 0 |
| `apps/desktop/src/lib/connection/jdbcProperties.ts` | 1 | 1 | 0 |
| `scripts/kylin-baseline-check.sh` | 50 | 5 | 45 |

- .cnb.yml: comments only; stage names/config values, upstream URL untouched. .ide/Dockerfile: comments only, build commands untouched. .ide/rust.md aur MQ README: prose/diagram labels/code comments translated; code examples/command statements unchanged. jdbcProperties.ts: DB2 explanatory comment only. Kylin script: comments only, actual output strings intentionally retained.
- No existing file deleted, renamed or dependency changed. Locale behavior, tests, user-facing strings and identifiers unchanged.
- Static checks: line counts unchanged; only listed Han-containing lines modified; non-doc edits only whole-line comments; fenced executable commands unchanged. Bash syntax check passed. Parsed YAML values compare equal using PyYAML. No actual application build, unit tests, integration tests or runtime tests run.

## Preserve / pending
- `src-tauri/src/startup_messages.rs`: intentional Chinese startup localization + locale tests; preserve and audit English counterpart.
- `src-tauri/src/frontend_logs.rs`, `crates/dbx-sql-core/src/sql_error_position.rs`, `crates/dbx-sql-core/src/parameter_defaults.rs`: Unicode fixtures/test comments; preserve.
- README language links / badges and Chinese localization resources: preserve. Third-party vendor, binary assets, licenses and original attribution untouched.
- CNB display labels and Kylin script runtime messages need consumer/reference/locale verification before translation. No source normalization should change upstream links, machine-readable values, diagnostics contracts, SQL/JSON fixtures, localized content or test expected values without explicit evidence.

## Selected read ledger (61 complete files)
| Baseline file | Han lines | State |
|---|---:|---|
| [.cnb.yml](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/.cnb.yml) | 18 | Batch 01 translated / residual preserved |
| [.cnb/web_trigger.yml](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/.cnb/web_trigger.yml) | 2 | Review / intentional localization or fixture |
| [.ide/Dockerfile](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/.ide/Dockerfile) | 11 | Batch 01 translated / residual preserved |
| [.ide/rust.md](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/.ide/rust.md) | 23 | Batch 01 translated / residual preserved |
| [.ide/rust.py](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/.ide/rust.py) | 0 | No Han characters in selected file |
| [.ide/test_rust.py](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/.ide/test_rust.py) | 0 | No Han characters in selected file |
| [apps/desktop/src/i18n/index.ts](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/apps/desktop/src/i18n/index.ts) | 0 | No Han characters in selected file |
| [apps/desktop/src/i18n/localePreference.ts](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/apps/desktop/src/i18n/localePreference.ts) | 0 | No Han characters in selected file |
| [apps/desktop/src/lib/backend/configCrypto.ts](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/apps/desktop/src/lib/backend/configCrypto.ts) | 0 | No Han characters in selected file |
| [apps/desktop/src/lib/connection/actionActivation.ts](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/apps/desktop/src/lib/connection/actionActivation.ts) | 0 | No Han characters in selected file |
| [apps/desktop/src/lib/connection/connectionColors.ts](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/apps/desktop/src/lib/connection/connectionColors.ts) | 0 | No Han characters in selected file |
| [apps/desktop/src/lib/connection/connectionFile.ts](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/apps/desktop/src/lib/connection/connectionFile.ts) | 0 | No Han characters in selected file |
| [apps/desktop/src/lib/connection/connectionPassword.ts](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/apps/desktop/src/lib/connection/connectionPassword.ts) | 0 | No Han characters in selected file |
| [apps/desktop/src/lib/connection/connectionSubmitNormalization.ts](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/apps/desktop/src/lib/connection/connectionSubmitNormalization.ts) | 0 | No Han characters in selected file |
| [apps/desktop/src/lib/connection/driverInstallProgressUi.ts](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/apps/desktop/src/lib/connection/driverInstallProgressUi.ts) | 0 | No Han characters in selected file |
| [apps/desktop/src/lib/connection/jdbcProperties.ts](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/apps/desktop/src/lib/connection/jdbcProperties.ts) | 1 | Batch 01 translated / residual preserved |
| [apps/desktop/src/lib/connection/oracleLegacyCharset.ts](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/apps/desktop/src/lib/connection/oracleLegacyCharset.ts) | 0 | No Han characters in selected file |
| [apps/desktop/src/lib/connection/rocketmqConfig.ts](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/apps/desktop/src/lib/connection/rocketmqConfig.ts) | 0 | No Han characters in selected file |
| [apps/desktop/src/lib/connection/sshConfigHosts.ts](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/apps/desktop/src/lib/connection/sshConfigHosts.ts) | 0 | No Han characters in selected file |
| [Cargo.toml](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/Cargo.toml) | 0 | No Han characters in selected file |
| [CONTRIBUTING.md](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/CONTRIBUTING.md) | 0 | No Han characters in selected file |
| [crates/dbx-core/src/admin/mq/README.md](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/crates/dbx-core/src/admin/mq/README.md) | 18 | Batch 01 translated / residual preserved |
| [crates/dbx-core/src/ai/tool_approval.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/crates/dbx-core/src/ai/tool_approval.rs) | 0 | No Han characters in selected file |
| [crates/dbx-core/src/connection/driver_runtime.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/crates/dbx-core/src/connection/driver_runtime.rs) | 0 | No Han characters in selected file |
| [crates/dbx-core/src/connection/parameters.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/crates/dbx-core/src/connection/parameters.rs) | 0 | No Han characters in selected file |
| [crates/dbx-core/src/data/sqlite_backup.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/crates/dbx-core/src/data/sqlite_backup.rs) | 0 | No Han characters in selected file |
| [crates/dbx-core/src/lib.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/crates/dbx-core/src/lib.rs) | 0 | No Han characters in selected file |
| [crates/dbx-core/src/query/read_only_gate.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/crates/dbx-core/src/query/read_only_gate.rs) | 0 | No Han characters in selected file |
| [crates/dbx-core/src/schema/metadata_batch.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/crates/dbx-core/src/schema/metadata_batch.rs) | 0 | No Han characters in selected file |
| [crates/dbx-formats/src/lib.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/crates/dbx-formats/src/lib.rs) | 0 | No Han characters in selected file |
| [crates/dbx-formats/src/xlsx_pictures.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/crates/dbx-formats/src/xlsx_pictures.rs) | 0 | No Han characters in selected file |
| [crates/dbx-platform/src/lib.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/crates/dbx-platform/src/lib.rs) | 0 | No Han characters in selected file |
| [crates/dbx-platform/src/path_utils.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/crates/dbx-platform/src/path_utils.rs) | 0 | No Han characters in selected file |
| [crates/dbx-platform/src/relaunch.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/crates/dbx-platform/src/relaunch.rs) | 0 | No Han characters in selected file |
| [crates/dbx-platform/src/version.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/crates/dbx-platform/src/version.rs) | 0 | No Han characters in selected file |
| [crates/dbx-sql-core/src/lib.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/crates/dbx-sql-core/src/lib.rs) | 0 | No Han characters in selected file |
| [crates/dbx-sql-core/src/parameter_defaults.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/crates/dbx-sql-core/src/parameter_defaults.rs) | 8 | Review / intentional localization or fixture |
| [crates/dbx-sql-core/src/sql_error_position.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/crates/dbx-sql-core/src/sql_error_position.rs) | 2 | Review / intentional localization or fixture |
| [crates/dbx-sql-core/src/tdsql_mysql.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/crates/dbx-sql-core/src/tdsql_mysql.rs) | 0 | No Han characters in selected file |
| [package.json](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/package.json) | 0 | No Han characters in selected file |
| [README.md](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/README.md) | 7 | Review / intentional localization or fixture |
| [scripts/ai-html-runtime-canary.mjs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/scripts/ai-html-runtime-canary.mjs) | 0 | No Han characters in selected file |
| [scripts/check-mq-integration.mjs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/scripts/check-mq-integration.mjs) | 0 | No Han characters in selected file |
| [scripts/db2-identifiers-proof.py](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/scripts/db2-identifiers-proof.py) | 0 | No Han characters in selected file |
| [scripts/dev-tauri.mjs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/scripts/dev-tauri.mjs) | 0 | No Han characters in selected file |
| [scripts/kylin-baseline-check.sh](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/scripts/kylin-baseline-check.sh) | 50 | Batch 01 translated / residual preserved |
| [scripts/manual-mcp-check.py](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/scripts/manual-mcp-check.py) | 0 | No Han characters in selected file |
| [scripts/package-web-static.sh](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/scripts/package-web-static.sh) | 0 | No Han characters in selected file |
| [scripts/release-node-packages.mjs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/scripts/release-node-packages.mjs) | 0 | No Han characters in selected file |
| [scripts/verify-cli-migration.mjs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/scripts/verify-cli-migration.mjs) | 0 | No Han characters in selected file |
| [scripts/verify-package-install.mjs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/scripts/verify-package-install.mjs) | 0 | No Han characters in selected file |
| [src-tauri/src/data_dir.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/src-tauri/src/data_dir.rs) | 0 | No Han characters in selected file |
| [src-tauri/src/frontend_logs.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/src-tauri/src/frontend_logs.rs) | 4 | Review / intentional localization or fixture |
| [src-tauri/src/macos_app_delegate.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/src-tauri/src/macos_app_delegate.rs) | 0 | No Han characters in selected file |
| [src-tauri/src/macos_escape_guard.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/src-tauri/src/macos_escape_guard.rs) | 0 | No Han characters in selected file |
| [src-tauri/src/main.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/src-tauri/src/main.rs) | 0 | No Han characters in selected file |
| [src-tauri/src/migration_gate.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/src-tauri/src/migration_gate.rs) | 0 | No Han characters in selected file |
| [src-tauri/src/promoted_build.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/src-tauri/src/promoted_build.rs) | 0 | No Han characters in selected file |
| [src-tauri/src/startup_messages.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/src-tauri/src/startup_messages.rs) | 21 | Review / intentional localization or fixture |
| [src-tauri/src/startup_recovery_noop.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/src-tauri/src/startup_recovery_noop.rs) | 0 | No Han characters in selected file |
| [src-tauri/src/temporary_workspace.rs](https://github.com/PRASHANT9559/Universal_database/blob/0418813b25f13988203d922187f659fc9a5eb066/src-tauri/src/temporary_workspace.rs) | 0 | No Han characters in selected file |

## Next batch
1. Obtain secure full repository checkout (valid TLS or authorized workspace checkout). No certificate disabling. Once available, scan all first-party text file contents (comments, docs, UI strings, strings/tests) and classify each reference with exact path/line.
2. English localization key parity and fallback review; don't remove zh support.
3. Continue targeted comment/docs batches. User-facing strings/identifiers require call-site checks, translation-key consistency, tests and careful review before changing behavior.
4. Actual build and runtime testing pending; do not mark Phase 01 complete.
