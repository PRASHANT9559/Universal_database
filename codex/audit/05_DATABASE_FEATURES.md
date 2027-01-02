# 05 — Database operations, SQL aur data management

**Baseline commit:** `3b25d754a6f88e65465ec4d2c64c0fccdbfa579b`

**Status:** Static source evidence; runtime verification pending. Sabhi explanations Roman Hinglish mein hain.

Function entrypoint evidence ko end-to-end support mat samjho. Engine-specific support aur error handling verify karna hai.

## Source-level evidence
Har row mein relevant source/declaration mile hain. Ye feature ki full implementation ya pass result ka proof nahi. Exact source pinned commit par clickable hai.

| ID | Capability / signal | Source evidence | Kya mila / limitation |
|---|---|---|---|
| 05-01 | SQL core | [crates/dbx-sql-core/src/lib.rs#L7](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-sql-core/src/lib.rs#L7) | SQL modules declared; supported dialect behavior test nahi hua. |
| 05-02 | Running query tracker | [crates/dbx-core/src/query/query_cancel.rs#L129](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/query/query_cancel.rs#L129) | Running query register/cancel infrastructure. |
| 05-03 | Read-only query gate | [crates/dbx-core/src/query/read_only_gate.rs#L58](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/query/read_only_gate.rs#L58) | Single read-only statement verification. |
| 05-04 | Batch metadata | [crates/dbx-core/src/schema/metadata_batch.rs#L34](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/schema/metadata_batch.rs#L34) | Table metadata batch function. |
| 05-05 | SQLite DDL preview | [crates/dbx-core/src/schema/table_structure_sql/sqlite_rebuild.rs#L59](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/schema/table_structure_sql/sqlite_rebuild.rs#L59) | Table change preview. |
| 05-06 | SQLite DDL apply | [crates/dbx-core/src/schema/table_structure_sql/sqlite_rebuild.rs#L69](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/schema/table_structure_sql/sqlite_rebuild.rs#L69) | Apply operation; atomicity and schema preservation check. |
| 05-07 | CSV export | [crates/dbx-core/src/data/csv_export.rs#L60](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/data/csv_export.rs#L60) | Table CSV export function, pagination tests present. |
| 05-08 | Table import plan | [crates/dbx-core/src/data/table_import.rs#L235](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/data/table_import.rs#L235) | Import mapping/inference model. |
| 05-09 | Data comparison | [crates/dbx-core/src/data/data_compare.rs#L158](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/data/data_compare.rs#L158) | Comparison result model; null, keys aur large data tests needed. |
| 05-10 | Cross-engine transfer | [crates/dbx-core/src/data/transfer.rs#L112](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/data/transfer.rs#L112) | Transfer FK policy helper; exact pairs and types test karo. |
| 05-11 | Database export | [crates/dbx-core/src/data/database_export.rs#L84](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/data/database_export.rs#L84) | Export compression options; restore drill pending. |
| 05-12 | SQL file import | [crates/dbx-core/src/data/sql_file_import.rs#L50](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/data/sql_file_import.rs#L50) | File directive processing signal. |
| 05-13 | Schema sync SQL | [crates/dbx-core/src/data/script_generator.rs#L148](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/data/script_generator.rs#L148) | Schema sync script renderer. |
| 05-14 | Schema diff | [crates/dbx-web/src/routes/schema_diff.rs#L77](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-web/src/routes/schema_diff.rs#L77) | Schema compare prepare route. |
| 05-15 | Mongo collection browse | [crates/dbx-core/src/query/mongo_ops.rs#L83](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/query/mongo_ops.rs#L83) | Collection listing orchestration. |
| 05-16 | Redis key scan | [crates/dbx-core/src/query/redis_ops.rs#L62](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/query/redis_ops.rs#L62) | Cursor/key scan operation. |
| 05-17 | Document DB listing | [crates/dbx-core/src/query/document_ops.rs#L51](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/query/document_ops.rs#L51) | Document browse function. |
| 05-18 | Two-phase transaction | [crates/dbx-core/src/query/two_phase_commit.rs#L11](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/query/two_phase_commit.rs#L11) | 2PC status model; commit/recovery behavior unverified. |
| 05-19 | PL debugging | [crates/dbx-core/src/query/pl_debug.rs#L22](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/query/pl_debug.rs#L22) | Debugger timeout/orchestration signal; actual dialect availability unknown. |

## Next verification checklist
- [ ] Sandbox SQLite, Postgres, MySQL, Mongo, Redis fixtures par CRUD/DDL/query/cancel/rollback test first.
- [ ] Har import/export format aur migration pair ki datatype, null, precision, collation, timezone, keys validation.
- [ ] Schema diff preview/apply/readback and recovery; destructive queries owner approval.
- [ ] Data compare/lineage/schema diff ke results fixtures se validate aur large-table performance measure.

## Review gate
Existing source ko modify nahi kiya. Unverified coverage ko complete nahi bolna. Owner review ke baad approved implementation scope aur tests record honge.
