# 01 — Repository Map (initial verified inventory)

## Scope and reproducibility
Repository: PRASHANT9559/Universal_database
Branch: main
Commit: 3b25d754a6f88e65465ec4d2c64c0fccdbfa579b
Tree: 097a34d94e4a42cc12459dddace5d65c60da62a6
Version: 0.6.86

Evidence: complete recursive Git tree (truncated=false), [Cargo.toml](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/Cargo.toml) (blob 33756e86ae99a70bbe9fc7e088970e182d43a26a), [package.json](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/package.json) (blob 15e7c195de03d041c744b85bb78b7d90d6576230). Counts include tracked vendored, generated, fixtures, and documentation files; file extensions are not proof of executable code. Root is excluded from directory count. No lines-of-code measure or full content audit is claimed.

- Tracked files (blobs): 8619
- Directories (tree entries): 1467
- Other git entries: 0

## File count by top-level location
| Location | Files |
|---|---:|
| `apps` | 4039 |
| `agents` | 1050 |
| `crates` | 1004 |
| `docs` | 911 |
| `packages` | 360 |
| `vendor` | 296 |
| `plugins` | 281 |
| `.github` | 233 |
| `src-tauri` | 167 |
| `deploy` | 120 |
| `scripts` | 73 |
| `compat` | 34 |
| `(root)` | 29 |
| `examples` | 8 |
| `.ide` | 4 |
| `skills` | 4 |
| `tests` | 2 |
| `.cargo` | 1 |
| `.cnb` | 1 |
| `.husky` | 1 |
| `patches` | 1 |

## Most frequent filename extensions
| Extension | Files |
|---|---:|
| ts | 3519 |
| rs | 1345 |
| vue | 672 |
| png | 536 |
| go | 521 |
| java | 339 |
| svg | 230 |
| md | 211 |
| mjs | 175 |
| yaml | 154 |
| json | 126 |
| jpg | 86 |
| mdx | 84 |
| toml | 67 |
| yml | 57 |

## Declared Rust workspace members (27)
- `src-tauri`
- `crates/dbx-core`
- `crates/dbx-driver-agent`
- `crates/dbx-driver-support`
- `crates/dbx-driver-elasticsearch`
- `crates/dbx-driver-mongodb`
- `crates/dbx-driver-mysql`
- `crates/dbx-driver-postgres`
- `crates/dbx-driver-redis`
- `crates/dbx-driver-sqlserver`
- `crates/dbx-drivers`
- `crates/dbx-sql`
- `crates/dbx-sql-core`
- `crates/dbx-sql-data`
- `crates/dbx-sql-dialect`
- `crates/dbx-sql-schema`
- `crates/dbx-plugin-runtime`
- `crates/dbx-formats`
- `crates/dbx-types`
- `crates/dbx-platform`
- `crates/dbx-ai-provider`
- `crates/dbx-web`
- `crates/dbx-mcp`
- `crates/dbx-cli`
- `crates/dbx-sqlite-worker`
- `crates/dbx-tauri-consul`
- `crates/dbx-tauri-schema`

## Core directory candidates (path evidence only)
- `crates/dbx-core/src/admin`
- `crates/dbx-core/src/ai`
- `crates/dbx-core/src/connection`
- `crates/dbx-core/src/data`
- `crates/dbx-core/src/db`
- `crates/dbx-core/src/host`
- `crates/dbx-core/src/observability`
- `crates/dbx-core/src/persistence`
- `crates/dbx-core/src/query`
- `crates/dbx-core/src/safety`
- `crates/dbx-core/src/scheduled_backup`
- `crates/dbx-core/src/schema`
- `crates/dbx-core/src/skills`

## Verified localization file paths
- `apps/desktop/src/i18n/locales/en.ts`
- `apps/desktop/src/i18n/locales/zh-CN.ts`
- `apps/desktop/src/i18n/locales/zh-TW.ts`

The presence of these files is not proof of complete English translations. UI fallback, language default, Chinese hard-coded strings and translation-key parity must be checked separately before any language changes.

## Technology signals from manifests
- Rust workspace; Tauri desktop source; Vue 3 and TypeScript frontend with Vite; pnpm workspace; CodeMirror SQL/editor dependencies; Vue I18n; Vitest test scripts.
- Confirmed package manifest scripts include typecheck, test, test:architecture, build, test:packages, benchmark:cli and bench:table-import. Script declarations do not demonstrate passing tests.
- Directory names suggest additional Go/Java driver agents and plugin integration; actual implementation and runtime boundaries remain to be reviewed.

## Pending scope
Every individual file's content, actual module responsibilities, dependency graph, LOC, localization scan, security, license audit, test executions and feature completeness remain unverified. This report is a baseline checkpoint, not a completed source audit.
