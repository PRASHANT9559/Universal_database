# Enterprise operations for the SQLite platform

Use Node 24.14+ and run `npm ci` after upgrading. Follow the [platform setup](README.md) for the operator credential. Keep the console on a private connection. The Enterprise tab appears for platform operators. It controls the optional service on port 4226. Changes here do not provision or terminate external DBX servers.

## Access and audit

Use an operator bearer token for the following routes under `/v1/{project}/{environment}`. Send JSON for requests with bodies.

1. Assign a project with `PUT /ops/organization` and `{"organization":"north"}`. The name creates or selects a group spanning all environments of assigned projects. Reassignment changes inherited policies.
2. In Users, specify a team when inviting a member. Alternatively add `"team":"sales"` to the standard `POST /invite` body. Send the single-use ticket privately. Team membership is specific to this environment. Roles use the existing reader, writer and admin permissions.
3. Inspect `GET /ops/team`. Revoke via `DELETE /ops/members/{owner}`. This suspends the account, removes password, linked providers, factors and tickets, and ends user sessions. Review shared API keys and rotate any known to the departing member separately.
4. Use `POST /ops/policy/preview` with `{"level":"org","blockSignup":true,"blockKeys":false}`. Submit the same payload to `/ops/policy/apply` to replace both flags. Use level `project` to affect one project. A block at either level wins. Preview shows the effective outcome for the current project. Signup restrictions allow administrator invitations. Blocking API keys denies their use without deleting them.
5. Search or export the latest 200 matches with `GET /ops/audit?q=policy`. For earlier pages pass `before` with the lowest returned sequence. Global `GET /audit` also includes driver and resource operations. Timestamps use Unix milliseconds. The service records HTTP outcomes, route patterns, recognized actor IDs and selected action details. Unauthenticated requests may appear as anonymous. This local log in `control.sqlite` is not tamper-proof. Protect it and plan retention.

## Authenticator apps

MFA is an application user API. Use a personal access token for enrollment. Never log the URI, password or recovery code.

1. Send `POST /mfa/start` with the current password in `password`. Import the returned otpauth URI into a trusted authenticator.
2. Within ten minutes send `POST /mfa/confirm` with the six-digit string in `code`. Save the returned recovery secret offline. Confirmation expires all existing sessions.
3. Call `POST /login` with email, password and a fresh `code`. A time step can only be accepted once. Social login is blocked while enrolled. Refresh tokens continue to rotate normally.
4. If the device is lost, replace code with `recovery` when signing in. This consumes the secret, revokes prior sessions and removes enrollment. Enroll a new device immediately.

## Resources and recovery

Global `GET /monitor` shows cumulative process CPU time, host load, memory and disk bytes, and open SQLite environments with active work counts. Container metrics can reflect host totals. Every 30 seconds the service closes unused workspace handles idle for five minutes, or sooner when SQLite is disabled. Active requests, streams and webhook jobs hold a reference. `POST /monitor` performs a five-minute sweep and records RSS before and after. Allocators may retain memory. The control database remains open.

Use Enterprise → Local recovery or these scoped endpoints.

| Request | Result |
| --- | --- |
| POST /ops/snapshot with `{"kind":"backup"}` | Creates a consistent SQLite copy and verifies checksum, schema integrity and foreign keys. |
| POST /ops/snapshot with `{"kind":"replica"}` | Refreshes a local read copy manually. |
| GET /ops/recovery | Returns recent backups and drills, replica health, age and published row event lag. |
| POST /ops/drill with kind and optional integer `at` | Copies the latest snapshot at or before that millisecond to an isolated file. Checks row counts and integrity. Inspect `failedStep`, elapsed milliseconds and missing row events even on HTTP 200. |

A replica drill disconnects a disposable SQLite reader and retries a cursor query on the standby. It measures local reconnect latency. There is no live traffic routing, continuous log replay, automatic promotion or cross-host replication. Event gaps exclude identity, storage and configuration changes.

Every successful snapshot and drill uses another full database file in `$UD_DATA/recovery/<id>.sqlite`. The drill ID is returned in `copy`. These files contain private records, password hashes and MFA seeds. Restrict access and use encrypted storage. Operations are synchronous and may block requests on large databases. Check free space first. There is no automatic pruning. Keep separate encrypted off-host backups of the entire stopped service data directory, including keys and controls. A local database copy alone cannot recover a lost VPS.
