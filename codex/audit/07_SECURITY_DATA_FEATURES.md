# 07 — Security, backup, recovery aur migration

**Baseline commit:** `3b25d754a6f88e65465ec4d2c64c0fccdbfa579b`

**Status:** Static source evidence; runtime verification pending. Sabhi explanations Roman Hinglish mein hain.

Security code hone se production security certification nahi hoti. Real customer data ya credentials use nahi hue.

## Source-level evidence
Har row mein relevant source/declaration mile hain. Ye feature ki full implementation ya pass result ka proof nahi. Exact source pinned commit par clickable hai.

| ID | Capability / signal | Source evidence | Kya mila / limitation |
|---|---|---|---|
| 07-01 | Read-only SQL gate | [crates/dbx-core/src/query/read_only_gate.rs#L58](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/query/read_only_gate.rs#L58) | Gate single provable read-only statement allow karta hai; bypass test pending. |
| 07-02 | Production protection | [crates/dbx-core/src/safety/production_safety.rs#L216](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/safety/production_safety.rs#L216) | Production DB detect function; cross-db scope check. |
| 07-03 | Timed write unlock | [crates/dbx-core/src/safety/write_unlock.rs#L43](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/safety/write_unlock.rs#L43) | Unlock with time windows; scope/cancellation tests. |
| 07-04 | Connection secrets | [crates/dbx-core/src/connection/connection_secrets.rs#L6](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/connection/connection_secrets.rs#L6) | Sensitive field categories tracked; keychain/at-rest encryption unverified. |
| 07-05 | Session credentials | [crates/dbx-core/src/connection/session_credentials.rs#L79](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/connection/session_credentials.rs#L79) | Credential write token/scoping model. |
| 07-06 | Encrypted config | [apps/desktop/src/lib/backend/configCrypto.ts#L36](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/lib/backend/configCrypto.ts#L36) | PBKDF2 SHA-256 aur AES-GCM 256-bit derive/encrypt/decrypt source. |
| 07-07 | SSH host key | [crates/dbx-driver-support/src/ssh_host_key.rs#L76](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-driver-support/src/ssh_host_key.rs#L76) | Host key comparison logic; changed/unknown key test needed. |
| 07-08 | Connection redaction | [apps/desktop/src/lib/connection/connectionStringRedaction.ts#L5](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/apps/desktop/src/lib/connection/connectionStringRedaction.ts#L5) | Redaction helper present; all logging paths verify. |
| 07-09 | Web login | [crates/dbx-web/src/auth.rs#L138](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-web/src/auth.rs#L138) | DBX Web login source; BaaS user auth se alag. |
| 07-10 | Web auth middleware | [crates/dbx-web/src/auth.rs#L359](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-web/src/auth.rs#L359) | Middleware source; session bypass/cookie expiry test pending. |
| 07-11 | Scheduled backup | [crates/dbx-core/src/scheduled_backup/models.rs#L52](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/scheduled_backup/models.rs#L52) | Schedule and retention fields exist. |
| 07-12 | Backup background worker | [crates/dbx-core/src/scheduled_backup/engine.rs#L47](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/scheduled_backup/engine.rs#L47) | Worker/heartbeat/scheduler signal. |
| 07-13 | SQLite backup | [crates/dbx-core/src/data/sqlite_backup.rs#L14](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/data/sqlite_backup.rs#L14) | Backup operation and temp file path handling. |
| 07-14 | SQLite restore | [crates/dbx-core/src/data/sqlite_backup.rs#L37](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/data/sqlite_backup.rs#L37) | Restore operation and source-file check. |
| 07-15 | Configuration cloud sync | [crates/dbx-web/src/routes/cloud_sync.rs#L28](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-web/src/routes/cloud_sync.rs#L28) | WebDAV/S3 transfer models; business data backup prove nahi karta. |
| 07-16 | Migration status | [crates/dbx-web/src/routes/migration.rs#L20](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-web/src/routes/migration.rs#L20) | Migration management status/start/retry paths; internal vs cross-engine difference trace karna. |

## Next verification checklist
- [ ] Secret leak, auth rate-limit, session/tenant isolation, RBAC, TLS, SSH, CSRF/SSRF and plugin permissions audit.
- [ ] Restore drills with checksum/integrity, interrupted job, disk full, retention and RPO/RTO measure.
- [ ] Incremental/PITR and all-engine backup coverage unverified; no fake backup promise.
- [ ] Live production DB par destructive test nahi; isolated fixtures only.

## Review gate
Existing source ko modify nahi kiya. Unverified coverage ko complete nahi bolna. Owner review ke baad approved implementation scope aur tests record honge.
