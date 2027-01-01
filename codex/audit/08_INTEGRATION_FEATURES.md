# 08 — Plugins, Web API aur integration

**Baseline commit:** `3b25d754a6f88e65465ec4d2c64c0fccdbfa579b`

**Status:** Static source evidence; runtime verification pending. Sabhi explanations Roman Hinglish mein hain.

Existing web backend aur plugin runtime ko reuse karo. Generated public APIs, application BaaS aur enterprise marketplace separate proposals hain.

## Source-level evidence
Har row mein relevant source/declaration mile hain. Ye feature ki full implementation ya pass result ka proof nahi. Exact source pinned commit par clickable hai.

| ID | Capability / signal | Source evidence | Kya mila / limitation |
|---|---|---|---|
| 08-01 | Web OpenAPI | [crates/dbx-web/src/main.rs#L104](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-web/src/main.rs#L104) | OpenAPI JSON handler exists; stable public API claim nahi. |
| 08-02 | Web route modules | [crates/dbx-web/src/routes/mod.rs#L5](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-web/src/routes/mod.rs#L5) | Web route categories declared. |
| 08-03 | Web query route | [crates/dbx-web/src/routes/query.rs#L17](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-web/src/routes/query.rs#L17) | Query route declarations; registration and auth enforcement pending. |
| 08-04 | Plugin manifest | [crates/dbx-plugin-runtime/src/plugins/manifest.rs#L114](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-plugin-runtime/src/plugins/manifest.rs#L114) | Plugin manifest/version/entrypoint schema. |
| 08-05 | Plugin permission whitelist | [crates/dbx-plugin-runtime/src/plugins/manifest.rs#L29](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-plugin-runtime/src/plugins/manifest.rs#L29) | Permission names declared; enforcement audit pending. |
| 08-06 | Plugin signatures | [crates/dbx-plugin-runtime/src/plugins/installer.rs#L47](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-plugin-runtime/src/plugins/installer.rs#L47) | Signature status/trust store/Ed25519 source signal; tamper validation test pending. |
| 08-07 | Plugin sidecar | [crates/dbx-plugin-runtime/src/plugins/runtime.rs#L178](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-plugin-runtime/src/plugins/runtime.rs#L178) | Sidecar session model and runtime code. |
| 08-08 | Plugin host | [crates/dbx-plugin-runtime/src/plugins/host.rs#L125](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-plugin-runtime/src/plugins/host.rs#L125) | Host orchestration struct. |
| 08-09 | Plugin filesystem | [crates/dbx-plugin-runtime/src/plugins/filesystem.rs#L9](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-plugin-runtime/src/plugins/filesystem.rs#L9) | Method constants; access constraints verify. |
| 08-10 | Marketplace | [crates/dbx-plugin-runtime/src/plugins/marketplace.rs#L50](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-plugin-runtime/src/plugins/marketplace.rs#L50) | Plugin repository/catalog model. |
| 08-11 | MQ console | [crates/dbx-core/src/admin/mq/service.rs#L21](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/admin/mq/service.rs#L21) | MQ connection test source. |
| 08-12 | MQTT subscribe | [crates/dbx-core/src/admin/mqtt/service.rs#L34](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/admin/mqtt/service.rs#L34) | MQTT subscription function. |
| 08-13 | MQTT publish | [crates/dbx-core/src/admin/mqtt/service.rs#L44](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/admin/mqtt/service.rs#L44) | MQTT publishing function; permissions verify. |

## Next verification checklist
- [ ] Plugin SDK/manifest compatibility, package signing, sandbox/process isolation, update/rollback failure cases.
- [ ] Docker/Nix/desktop/web/CLI/MCP releases build-test alag; version aur binary-size measurements.
- [ ] Internal Web API aur public application API ko mix nahi karna; stability/permissions contract establish.
- [ ] Broker protocols, middleware adapters and unsupported engine capabilities per driver test.

## Review gate
Existing source ko modify nahi kiya. Unverified coverage ko complete nahi bolna. Owner review ke baad approved implementation scope aur tests record honge.
