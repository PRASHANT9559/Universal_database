# Universal Database application platform

The platform service adds an operator console, application identities and a SQLite data API alongside DBX. Run it on a trusted server. It is a separate Node.js 24 service with its own data volume, port and credentials. No application account can log in to DBX using its platform token.

## Developer tools

See the [Phase 2 guide](DEVELOPER.md) for GraphQL, functions, webhooks, Google and GitHub sign-in, email verification, recovery codes, API testing, project switching and SDKs.

## Start locally

From the repository root with Node.js 24.14 or later:

```sh
cd services/platform
npm ci --ignore-scripts
npm test
npm start
```

Open http://127.0.0.1:4226 and enter the operator key printed **to a file** at `~/.universal-platform/admin-key`. The server logs the file path only. Use a private terminal to read the file. Keep the key out of chat, screenshots, URLs, client bundles and source control. Use **Lock** after a session. Set `UD_DATA` to an absolute private directory outside the checkout for a different data location.

This starts the platform alone. To enforce its driver settings in a separately built dbx-web process, point `DBX_DRIVER_POLICY_FILE` at the same `$UD_DATA/policy/enabled` file and give dbx-web read-only access to that directory. Never grant dbx-web access to the platform data directory. Docker separates the volumes automatically.

## Managed VPS installation

Use either server option from the repository root. Docker BuildKit, Compose v2 and the [server prerequisites](../../deploy/INSTALL.md) are required.

```bash
read -rsp 'DBX dashboard password: ' DBX_PASSWORD
echo
export DBX_PASSWORD
node scripts/install-mode.mjs web --platform
# For the headless DBX API instead, use backend-only --platform.
docker compose -f deploy/installation.yml -f deploy/platform.yml exec -T platform cat /data/admin-key
unset DBX_PASSWORD
```

Keep `--platform` on every managed upgrade. Omitting it selects the standalone DBX configuration without the server policy mount. The platform container owns the driver list. DBX reads it through a separate read-only mount. Both ports bind to VPS loopback. On your laptop:

```sh
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:4226:127.0.0.1:4226 -L 127.0.0.1:4224:127.0.0.1:4224 user@your-vps
```

Port 4224 serves DBX. Port 4226 serves the admin console and application endpoints, including when DBX runs headless. Keep the console and operator endpoints private. For an external application, expose only the required paths through a TLS reverse proxy, preserve the request host, disable proxy buffering for events and enforce traffic limits. Cross-origin browser requests are disabled. Use a same-origin proxy. Do not expose the operator key to applications.

## First project

1. Enter a project ID such as `shop`, choose development, test or production and select **Provision**. Repeating this opens the same environment. Each pair has a separate SQLite database, JWT signing key, users, sessions, API keys, buckets and tables.
2. In **Server drivers**, enable `sqlite`. This server-wide choice also controls the published SQLite API. To connect through the DBX UI, enable the matching local switch too. Turning a type off blocks new managed connections without killing existing pools, transactions or external database services. Background processes using other connection paths require separate validation.
3. In DBX Project Studio, export a SQLite project as JSON. In **Tables**, select the file, review the project and environment, then publish. This creates empty tables with constraints and an OpenAPI download. Keep only intended tables and all their referenced tables in the input. Publishing never imports credentials or existing rows.
4. In **Users**, invite a writer. Deliver the one-time ticket privately to the intended recipient. In **API keys**, issue a reader key for a trusted server if needed. A project administrator can manage users, keys, buckets and tables within their environment. Only the operator can provision environments or change the VPS policy.
5. In **Storage**, create a private bucket. Public buckets allow anyone who knows a file URL to download it. Bucket visibility is fixed at creation.

## Application requests

The base URL below uses the test environment. Send JSON bodies with `Content-Type: application/json`. Use `Authorization: Bearer <access token or API key>` on protected routes. Read credentials interactively instead of entering literals in shell history.

```bash
BASE=http://127.0.0.1:4226/v1/shop/test
read -rsp 'Reader key: ' KEY
echo
curl -fsS -H "Authorization: Bearer $KEY" "$BASE/openapi.json"
curl -fsS -H "Authorization: Bearer $KEY" "$BASE/data/customers?limit=20"
curl -N -H "Authorization: Bearer $KEY" -H 'Last-Event-ID: 0' "$BASE/events/customers"
unset KEY
```

Paths in the table are relative to `/v1/{project}/{environment}`.

| Method and path | Input and behavior |
| --- | --- |
| POST /signup | `email,password` creates a pending reader. Verify the person's identity independently before approving. SMTP verification is optional. |
| POST /redeem | `ticket,password` accepts an invitation or resets a password. Password length is 12–256 characters. The initial invitation lasts 24 hours. Renewed invitations and resets last 15 minutes. |
| POST /login | `email,password` returns a 15-minute access JWT and a rotating refresh token. |
| POST /refresh | `refresh` replaces both tokens. Session lifetime is seven days from login. |
| POST /logout | Revoke the current user session. Suspension, password reset and role changes invalidate prior sessions. |
| GET /users?q= | Admin email search, up to 200 results. |
| POST /invite | Admin supplies `email,role` and receives the ticket once. |
| PATCH /users/{id} | Admin sets `status` (active or suspended) or `role` (reader, writer or admin). Approve pending users before promoting them. |
| POST /users/{id}/ticket | Admin issues a new invite or reset ticket after verifying identity. |
| GET or POST /keys | Admin lists metadata or supplies `label,scope` (reader or writer) to issue a 90-day key. |
| POST /keys/{id}/rotate, DELETE /keys/{id} | Admin replaces or revokes the key immediately. |
| POST /publish, GET /tables, GET /openapi.json | Admin publishes a version 1 SQLite project. Authenticated clients can inspect definitions and the generated REST contract. |
| GET or POST /data/{table} | List rows with `after` and `limit` (maximum 200), or insert a JSON object. SQLite assigns the integer primary key. |
| GET, PATCH or DELETE /data/{table}/{id} | Read, update selected fields or delete a row. Writes require writer or admin access. |
| GET /events/{table} | Server-sent events with sequence, resource, action and record ID. No cursor starts at the current end. Reconnect with `Last-Event-ID` or `?after=`. The stream rechecks authorization each second. |
| GET /buckets, POST /buckets/{bucket} | Admin lists usage or creates a bucket using `{"public":false}`. |
| PUT /files/{bucket}/{name} | Writer or admin user session, `application/octet-stream`, maximum 8 MiB. Existing files cannot be overwritten. |
| GET or DELETE /files/{bucket}/{name} | Private downloads require the owner or an admin. Deletion requires the owner with write permission or an admin. Keys cannot own files. |

Operator-only absolute routes are `PUT /projects/{project}/{environment}`, `GET /drivers` and `PUT /drivers/{type}` with `{"enabled":true}`. Driver choices persist across restarts. Access keys are stored as digests. Never share a writer key with untrusted clients.

## Operational limits

- This is a single-instance SQLite implementation. Tables are project-wide. Reader access covers **every published row** in that environment. There are no per-row policies. Use isolated environments for distinct trust boundaries.
- REST publication accepts new tables with one non-null integer primary key, up to 30 tables and 60 fields per table. Use ASCII identifiers. Dates are text, decimal values use SQLite REAL, integers must be JavaScript-safe. Avoid floating point for exact monetary amounts.
- Realtime tracks the published tables via SQLite triggers. It does not subscribe to arbitrary DBX connections. Up to 128 open streams share the process. Monitor event history and storage growth. There is no automatic event pruning.
- The default request limit is 120 per minute per client IP. Password login allows 15 requests per minute. OAuth and OTP routes allow 10 per minute each. Clients behind the same tunnel or proxy may share limits.
- Back up the platform data volume, including signing keys, operator key and SQLite files, plus the separate policy volume. Stop writes and use a consistent snapshot. Restore-test before relying on backups. To rotate the operator credential, stop the service, protect the old key, replace the file with a fresh random 32-byte base64url secret readable only by its owner and restart.
- The isolated API tests use disposable workspaces. For browser testing install Python Playwright, set `CHROMIUM` to a Chromium executable and run `python3 test/console.py` with port 4226 free.
