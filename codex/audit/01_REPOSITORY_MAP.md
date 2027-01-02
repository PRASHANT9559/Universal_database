# 01 — Repository aur directory map

**Baseline commit:** `3b25d754a6f88e65465ec4d2c64c0fccdbfa579b`

**Status:** Static source evidence; runtime verification pending. Sabhi explanations Roman Hinglish mein hain.

## Actual baseline
- 8,619 original tracked blob files; 1,467 directory entries (root excluded); tree response truncated nahi thi.
- Original tree: `097a34d94e4a42cc12459dddace5d65c60da62a6`. App manifest version 0.6.86.
- Rust files 1,345; TS 3,519; Vue 672; Go 521; Java 339; Markdown 211. Filename-extension counts hain, LOC nahi.
- [Cargo.toml](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/Cargo.toml) aur [package.json](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/package.json) manifest evidence.

| Folder | Tracked files |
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

## 27 Rust workspace members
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

## Major areas
- apps/desktop: UI, localization, stores, adapter layer.
- crates/dbx-core: connection, data, schema, query, AI, safety, backup, admin orchestration.
- src-tauri: native command handlers aur desktop lifecycle.
- agents/drivers: 56 agent directories, exact working database count nahi.
- plugins/packages/deploy/docs/scripts/vendor: plugin, packaging, deployment, docs, scripts aur vendored code candidate areas.

## Scope
Full tree verified; complete source contents, LOC, dependency graph, first/third-party classification aur runtime behavior pending. [09_IMPLEMENTATION_AUDIT.md](09_IMPLEMENTATION_AUDIT.md) mein bounded source read ledger hai.
