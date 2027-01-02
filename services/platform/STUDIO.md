# Backend Studio

Open the platform operator console, choose a test or development environment, enable SQLite in Server drivers, and open Studio. Keep driver switches off until needed. The optional service and its data directory are described in [platform setup](README.md).

## Build and test a sample

1. Enter “Shop with orders”, choose user sessions and reader access, and draft the backend. Without AI the console offers shop, school and task templates selected by keywords.
2. Inspect the editable Project Studio v1 JSON, including the integer keys, reference and view. Approve the build to create new tables and a read route in a transaction. Production builds and conflicting names are rejected. This writes to the selected sandbox, so use a disposable one.
3. Invite a writer from Users and sign in as described in the platform guide. Use that access token to POST `{"name":"Mira"}` to `/data/customers` and GET `/views/customers`. Paths here are relative to `/v1/{project}/{environment}`.
4. In Read API, choose customers, the route directory, the name field, a name filter and the test value Mira. Open in API tester and send the preview. Return to Studio to publish. GET `/views/directory?value=Mira` returns up to 100 matches. Publishing an existing route replaces it.

View settings control only that route. Session mode excludes API keys. Bearer mode also allows scoped keys. The role is a minimum. Existing REST and GraphQL endpoints still expose the underlying records according to platform permissions. Do not use a projection to hide sensitive columns from existing database readers.

## Assistant and database advisor

AI is opt-in. Configure a trusted HTTPS chat completions endpoint in the relevant environment of the private integrations.json file under UD_DATA. Restart after changes. Never commit real credentials.

```json
{
  "shop/test": {
    "ai": {"url":"https://provider.example/v1/chat/completions","model":"your-model","key":"replace-locally"}
  },
  "scheduler": {"minFreeMB":256,"maxLoad":4}
}
```

Selecting AI sends the app description, aggregate SQLite health metrics or a sample plan report including schema identifiers to the configured provider. Avoid sensitive descriptions. Generated text cannot execute SQL. Review all suggestions and schema drafts. Without a provider the advisor uses local rules. The build applies validated table definitions and selected access options. Model output never supplies auth secrets.

Health reports free pages, failed webhook deliveries and statistics availability. Collecting statistics runs ANALYZE. Query comparison copies a single column into an isolated SQLite sample with up to 5,000 rows and 4 MiB of values. It compares five equality lookups before and after a candidate index, including plan and result agreement. Timings are illustrative and exclude index construction. Existing indexes are not copied. Creating a real index or running ANALYZE requires explicit operator confirmation and can block other work.

## Workflows and scheduling

Choose a published table, INSERT or UPDATE, an optional equality condition and an inbox notification or required-field check. Test against a row ID without writing. Start to process future events. The worker reads the latest row, so rapid edits can change what the condition sees. Validation failures are logged after the write and do not reject it. Review up to 100 runs and messages. Stop a workflow before replacing it. Use a fresh workflow name to distinguish historical records.

Every five seconds the service checks the SQLite switch, host free memory and one-minute load before processing one event per workflow in open workspaces. Limits default to 128 MiB and available CPU count. Retries run on later eligible ticks. After restart or idle cleanup, reopen the environment to resume saved cursors. Host metrics may differ from container quotas. The same limits gate Linux DuckDB mirror batches before opening the database and between events. A deferred batch returns a reason. Rerun it later to resume. It never enables a driver or controls external server processes.

## Offline edits

Use the browser module in a same-origin application. Supply the authenticated user ID and a function returning the current writer token.

```js
import { offlineQueue } from "./sdk/offline/queue.mjs";
const queue = offlineQueue(location.origin + "/v1/shop/test", userId);
queue.edit("customers", customer.id, customer, {name:"Mira"});
const disconnect = queue.connect(getWriterToken, console.log);
```

Call disconnect on logout. The queue persists changed fields and original values in browser storage. Use a private device or supply a protected Storage implementation. Tokens stay out of storage. A reconnect or explicit flush retries the same operation ID. The server checks the owner and original field values. On HTTP 409 review the current row, discard the blocked operation by ID and submit a reviewed edit. Only updates to existing rows are supported. Server receipts contain the original result and need a retention policy.

## SQLite to DuckDB mirror

Run the optional Python CLI on a trusted Linux host with direct access to the platform data directory and its default policy file. Use a separate private destination file per table. Both drivers must be enabled. This is an operator file tool outside the web service.

```sh
python3 -m pip install duckdb==1.4.4
python3 sdk/sync/mirror.py "$UD_DATA" shop test customers customers.duckdb '{"name":"display_name"}' --limit 500
```

Rerun to resume from the committed event cursor. The replica stores mapped values as text with nulls preserved. Each event reconciles the latest row state, including deletions. Destination edits are detected when a corresponding source event arrives. By default a conflict stops progress. Review the changes before using `--resolution source` to overwrite conflicts in that batch. There is no reverse replication. Use a fresh destination after restoring an older source snapshot.

## Verification

Run `node --test --test-concurrency=1 test/*.test.js`, `PYTHONPATH=. python3 test/mirror.py` with DuckDB installed, and `CHROMIUM=/usr/bin/chromium python3 test/console.py` with Playwright available. Tests use temporary data and simulated AI responses.
