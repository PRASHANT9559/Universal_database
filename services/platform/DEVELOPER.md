# Developer platform

The Phase 2 endpoints run inside the [application platform](README.md). Use Node.js 24.14+ and run `npm ci --ignore-scripts` in `services/platform` after upgrading. Back up the data directory first. On first access the service adds SQLite tables and an event trigger to each workspace. The existing operator key, project data and driver list stay in place.

For Docker, rebuild with the same managed server option and `--platform`. Configure integrations in the persistent platform data volume. A single service instance owns each data directory.

## Try the API

1. Provision `shop/test` in the console at port 4226. Enable SQLite, then publish the Project Studio **blank** SQLite template. It contains an `items` table.
2. Choose **API tester**. Paths are relative to `/v1/shop/test`. Send `GET /tables` to inspect published tables. Use a project reader token for read-only checks. The console uses the current credential if you leave the token blank.
3. Send `POST /graphql` with JSON in the body. Writes require a writer or admin. Confirm the change, then use the list query to inspect the result.

```json
{"query":"mutation Add($label:String!){insert_items(values:{name:$label}){id name}}","variables":{"label":"Notebook"}}
```

```json
{"query":"{list_items(limit:10){id name}}"}
```

Use `GET /graphql/schema` for the generated schema. Other fields include `get_items(id:1)`, `update_items(id:1,values:{name:"Pen"})` and `delete_items(id:1)`. The API accepts one query or mutation with one root field per request. Fragments, introspection and repeated column selection are disabled. Fields starting with two underscores, including optional leading x characters, get an additional x prefix. GraphQL and REST use the same published tables, permissions and event triggers. GraphQL clients should check both HTTP status and the response's `errors` field.

The tester accepts JSON, relative paths and Accept, Content-Type or X- headers. Binary uploads and event streams require a dedicated client. The response may show secrets returned by the endpoint. The last ten history entries include method, time and status only. Switching environments clears the response, forms and history. Only the operator can enumerate all provisioned environments via `GET /projects`. A project administrator opens a different environment with its own credentials.

## Functions

As an administrator send `POST /functions/discount/deploy` with a synchronous JavaScript function expression. Inputs, bindings and outputs must be JSON compatible.

```json
{"source":"(input, secrets) => ({ total: input.amount * 0.9 })"}
```

- Invoke with `POST /functions/discount/invoke` and `{"amount":100}`. Any authenticated project reader can invoke a deployed function.
- Deploy another version and use `POST /functions/discount/rollback` with `{"version":1}` to reactivate version 1.
- Admins can inspect `GET /functions/discount/logs`. Each entry contains time, version, duration and status. Inputs, source, outputs and bindings are excluded.
- Each invocation starts a new QuickJS VM in a worker with a 12 MiB VM memory limit, 250 ms execution deadline and three-second worker timeout. At most four workers run concurrently. Source requests are limited to 32 KiB and invocation input and serialized output to 64 KiB each. No host filesystem, network, Node globals or async runtime are exposed.
- Trust only administrators who are allowed to read the function's configured bindings. Code can deliberately return a binding to any caller. Keep deployment private. These limits have not been audited for hostile multi-tenant execution.

## Integrations

Place a private `integrations.json` inside `UD_DATA` (default `~/.universal-platform`, Docker `/data`). The service reads it on startup. Give the service account read access, restrict permissions to the owner and restart after changes. Keep real values out of Git. Omit unused sections. The names and placeholders below are examples.

```json
{
  "shop/test": {
    "functions": {"discount": {"plan": "demo"}},
    "hooks": {"warehouse": {"url": "https://warehouse.example.org/events", "key": "<random-signing-secret>"}},
    "oauth": {
      "google": {"origin": "https://app.example.org", "clientId": "<id>", "secret": "<secret>"},
      "github": {"origin": "https://app.example.org", "clientId": "<id>", "secret": "<secret>"}
    },
    "smtp": {"host": "smtp.example.org", "port": 465, "from": "accounts@example.org", "auth": {"user": "<user>", "pass": "<password>"}}
  }
}
```

### Signed webhooks

Use a separate random signing key of at least 32 characters per trusted HTTPS destination. Keep destinations under operator control. Never accept arbitrary receiver URLs from users. Redirects are disabled. Admins register selected events via `POST /hooks`:

```json
{"table":"items","action":"INSERT","destination":"warehouse"}
```

Create separate registrations for UPDATE and DELETE. Use `GET /hooks`, `DELETE /hooks/{id}` and `GET /deliveries` for management and the latest 100 delivery records. Deleting a hook removes its queue and history. The queue survives restarts and stores status codes. Five attempts use delays of 1, 4, 16 and 64 seconds. A five-second request timeout applies. The dispatcher reads up to eight records per workspace per tick. Delivery order may change on retries.

Verify `X-UD-Signature` as `sha256=` plus the lowercase hex HMAC-SHA256 over the exact bytes of `X-UD-Time + "." + rawBody` with the shared key. Use constant-time comparison, reject stale timestamps (Unix milliseconds) and deduplicate the signed `delivery` ID. Each body identifies the scope, table, action, row ID and sequence. Fetch row contents separately if authorized. Return 2xx after recording the delivery.

### Google and GitHub

Register each provider's callback as `https://app.example.org/v1/shop/test/oauth/google/callback` or `https://app.example.org/v1/shop/test/oauth/github/callback`. Use your exact public origin without a trailing slash. Put the app, OAuth routes and `/oauth.js` on the same origin, use HTTPS outside loopback and exclude callback query strings from proxy logs.

First sign in with the application account. Call `client.oauth("google",{link:true})` from a user click, or substitute `github`. Later use `client.oauth("google")` for login. Allow popups. Cancellation returns false. The callback verifies a five-minute single-use state, a path-scoped browser cookie, PKCE and the provider subject. Accounts are linked only by an explicit signed-in user. A matching email never merges accounts. Password reset clears linked identities.

A custom client starts with `POST /oauth/{provider}/start` and JSON `{"link":false}`. For linking set link to true and pass the user's bearer token. Retain the browser cookie, then navigate to the returned URL. The browser callback sends its result to the same-origin opener via `/oauth.js`. JSON clients must preserve the callback cookie and state. Never put an application access token in a URL.

### Email codes

Use TLS on port 465 or STARTTLS on the configured alternative port. Submit `POST /otp/request` with `{"email":"person@example.org","purpose":"verify"}`. Then send the same fields plus the six-digit string `code` to `POST /otp/confirm`. Email verification leaves the existing admin approval requirement in place. For password recovery use `recover` and provide the new `password` at confirmation. Only verified active accounts qualify.

Codes expire after ten minutes. Five failed attempts exhaust a code. Resends have a 60-second cooldown. A successful confirmation consumes the codes. Recovery revokes previous sessions, tickets and social links. Missing provider or mail configuration returns HTTP 503. Local integration tests use simulated providers, mail and webhook receivers.

## SDKs and tests

- [JavaScript](sdk/javascript/client.js) and [sample](sdk/javascript/example.js). Import the ES module directly. Use login, refresh, logout, contract, list, get, insert, update, remove, graphql, oauth, requestCode and confirmCode.
- [Python](sdk/python/universal_db.py) and [sample](sdk/python/example.py). Python 3.10+ standard library. The writer sample inserts and deletes one test record. Use a disposable workspace.
- [Native Flutter / Dart](sdk/flutter/lib/universal_db.dart) and [Flutter example](sdk/flutter/example/lib/main.dart). The data client uses dart:io on mobile and desktop. Supply a trusted HTTPS project base with `--dart-define=UD_BASE=https://app.example.org/v1/shop/test`. In the example folder generate the required Flutter platform files with `flutter create --platforms=android,ios .` in a scratch copy, preserving the supplied pubspec and main.dart. Run `flutter pub get`, configure flutter_secure_storage for your platform and run the example. Save the replacement refresh token immediately after restore. No API key belongs in a mobile app.

For the JavaScript and Python examples, set `UD_BASE`, `UD_EMAIL` and `UD_PASSWORD` in a private shell using an approved test account. Run `node sdk/javascript/example.js` or `python3 sdk/python/example.py`. Unset the credentials afterward. Use HTTPS or loopback. All samples expect the blank template's items table.

From this folder run `npm test`. Set `DART` to a Dart executable to include native session restoration in the HTTP test. Run `python3 test/console.py` with Playwright and Chromium for the dashboard checks. The platform test suite uses disposable workspaces and an ephemeral local port.
