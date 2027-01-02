# Installation choices

From the repository root run `node scripts/install-mode.mjs` with Node.js 22.13+ or 24 LTS. Pick a number or pass the command name below. These are source builds. Beginner, Developer and Enterprise remain separate preferences inside the UI.

| Choice | Command name | Result |
| --- | --- | --- |
| 1 | `desktop` | Uses pnpm and Tauri to build the native desktop application with local database access. Install the resulting platform bundle from the Cargo release bundle directory. |
| 2 | `backend-only` | Runs dbx-web in Docker without frontend assets. BuildKit skips the frontend stage. Use choice 4 on your laptop. |
| 3 | `web` | Runs dbx-web and serves the built frontend. Open the tunnel URL directly in a browser. |
| 4 | `client` | Builds the UI on your laptop and starts a loopback-only browser client. A local proxy forwards API calls to the configured server. No local Rust server is needed. |

## VPS setup

Use Docker with BuildKit and Compose v2. Source compilation needs additional memory, disk and time. In Bash set the login password before selecting 2 or 3. Keep the password out of Git and shell history. Docker administrators can inspect container environment variables.

```bash
read -rsp 'DBX login password: ' DBX_PASSWORD
echo
export DBX_PASSWORD
node scripts/install-mode.mjs
unset DBX_PASSWORD
```

The server binds to the VPS loopback interface on port 4224. On the laptop open a separate terminal and keep this SSH tunnel running, replacing the account and hostname.

```sh
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:4224:127.0.0.1:4224 user@your-vps
```

- With choice 3 open http://127.0.0.1:4224/ and sign in.
- With choice 2 run choice 4 on the laptop, accept the default backend URL and open http://127.0.0.1:4225/ to sign in. The API server alone has no homepage.
- Closing the tunnel disconnects the laptop. Docker keeps the VPS service running. Browser-only jobs stop with the browser.

Run the selector again with the same password to switch server modes. Both use the same Compose project and named data and backup volumes. Switching can interrupt active sessions. Existing deployments under other Compose project names keep their own volumes. Back up before migrating. For lifecycle commands set DBX_PASSWORD as above and use e.g. `DBX_TARGET=web docker compose -f deploy/installation.yml stop` with your selected target.

## Laptop setup

The installer uses npm to run the repository's pinned pnpm version. Use the same source revision as the server. Desktop builds also require Rust and the [Tauri platform prerequisites](https://v2.tauri.app/start/prerequisites/).

For later client launches use `node scripts/install-mode.mjs client --reuse`. Rebuild without `--reuse` after upgrades. To use a trusted HTTPS reverse proxy instead of SSH, set `DBX_BACKEND_URL=https://db.example.com` before starting the client. Only root URLs are supported. Enter the password in the application. Never include credentials in the URL.

The client uses Vite preview for local use only. Keep port 4225 private. Stop with Ctrl+C. Use a separate browser profile when switching servers to isolate local state and sessions. The proxy covers HTTP and streaming under `/api`. Native desktop integrations, MCP and WebSocket forwarding are outside this client mode.

## Optional managed platform

With the password set as above, run `node scripts/install-mode.mjs web --platform` or `node scripts/install-mode.mjs backend-only --platform`. Keep the flag on subsequent deployments. This starts an additional Node.js service on loopback port 4226. The operator must enable server drivers before new connections can open. Standalone installations do not mount this policy. See the [operator guide](../services/platform/README.md) for SSH access, operator key retrieval, storage and API examples.
