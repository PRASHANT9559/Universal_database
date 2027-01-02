# 06 — AI, MCP, CLI aur automation

**Baseline commit:** `3b25d754a6f88e65465ec4d2c64c0fccdbfa579b`

**Status:** Static source evidence; runtime verification pending. Sabhi explanations Roman Hinglish mein hain.

DBX mein AI aur MCP ka foundation already hai; naye agent banane se pehle permissions aur current tools trace karna hai.

## Source-level evidence
Har row mein relevant source/declaration mile hain. Ye feature ki full implementation ya pass result ka proof nahi. Exact source pinned commit par clickable hai.

| ID | Capability / signal | Source evidence | Kya mila / limitation |
|---|---|---|---|
| 06-01 | Provider abstraction | [crates/dbx-ai-provider/src/lib.rs#L6](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-ai-provider/src/lib.rs#L6) | AI crate aur Claude Code/Codex/Cursor CLI modules declared; runtime setup unverified. |
| 06-02 | Agent loop | [crates/dbx-core/src/ai/agent_loop.rs#L356](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/ai/agent_loop.rs#L356) | Agent execution entrypoint. |
| 06-03 | Agent turn limit | [crates/dbx-core/src/ai/agent_loop.rs#L40](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/ai/agent_loop.rs#L40) | Turn range clamp function. |
| 06-04 | Agent result limit | [crates/dbx-core/src/ai/agent_tools.rs#L55](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/ai/agent_tools.rs#L55) | Result row cap constant; enforcement across tools test karo. |
| 06-05 | Tool approval | [crates/dbx-core/src/ai/tool_approval.rs#L81](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/ai/tool_approval.rs#L81) | Pending approval registration/resolution with timeout. |
| 06-06 | MCP connection policy | [crates/dbx-core/src/ai/mcp_policy.rs#L105](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/ai/mcp_policy.rs#L105) | Allowlist function exists. |
| 06-07 | MCP tool policy | [crates/dbx-core/src/ai/mcp_policy.rs#L118](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/ai/mcp_policy.rs#L118) | Tool permission function. |
| 06-08 | MCP access levels | [crates/dbx-core/src/ai/mcp_access.rs#L67](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/ai/mcp_access.rs#L67) | Read/write access mode enums. |
| 06-09 | MCP catalog | [crates/dbx-core/src/ai/mcp_catalog.rs#L345](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-core/src/ai/mcp_catalog.rs#L345) | Tool catalog builder; actual registered tool count pending. |
| 06-10 | MCP list connection model | [crates/dbx-mcp/src/server.rs#L82](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-mcp/src/server.rs#L82) | Connection listing request model. |
| 06-11 | MCP transports | [crates/dbx-mcp/src/lib.rs#L8](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-mcp/src/lib.rs#L8) | HTTP/auth/session/approval module declarations. |
| 06-12 | CLI dispatch | [crates/dbx-cli/src/main.rs#L244](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-cli/src/main.rs#L244) | CLI backend dispatch entrypoint. |
| 06-13 | CLI query | [crates/dbx-cli/src/main.rs#L321](https://github.com/PRASHANT9559/Universal_database/blob/3b25d754a6f88e65465ec4d2c64c0fccdbfa579b/crates/dbx-cli/src/main.rs#L321) | CLI query operation entrypoint. |

## Next verification checklist
- [ ] AI/agent writes ke liye explicit approval, read-only defaults, least-privilege DB credentials, preview + deterministic validation proposed.
- [ ] Cloud provider ke paas data jaane par consent and redaction verify karo.
- [ ] MCP transport auth, tool allow/deny, timeout, cancellation, transaction isolation and plugin tool permission tests.
- [ ] CLI output JSON/error/exit code, offline limitations and command behavior test; new multi-agent orchestration approval pending.

## Review gate
Existing source ko modify nahi kiya. Unverified coverage ko complete nahi bolna. Owner review ke baad approved implementation scope aur tests record honge.
