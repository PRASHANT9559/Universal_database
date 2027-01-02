# Universal Database

Universal Database is a desktop and web application for managing databases from one workspace. Connect to systems such as PostgreSQL, MySQL, SQLite, MongoDB and Redis to explore data, write queries and manage schemas. Available operations depend on the database driver.

## Installation

From the repository root, use Node.js 22.13+ or 24 LTS to open the installation menu.

```sh
node scripts/install-mode.mjs
```

| Option | Where to run it | What it does |
| --- | --- | --- |
| 1. Desktop | Your computer | Builds the native application with local database tools. |
| 2. Backend only | VPS | Runs the API in Docker without frontend files. Pair it with option 4. |
| 3. Backend + Web UI | VPS | Runs the API and serves the interface to your browser. |
| 4. Client only | Your computer | Runs the browser interface locally and forwards API requests to a remote server. |

For VPS installations, set `DBX_PASSWORD` before starting the menu. The server listens on the VPS loopback interface at port `4224`. Follow the [installation guide](deploy/INSTALL.md) for prerequisites, SSH tunneling and sign-in.

## Application backend

Add the optional [application platform](services/platform/README.md) with `node scripts/install-mode.mjs web --platform` or `node scripts/install-mode.mjs backend-only --platform` after setting `DBX_PASSWORD`. The separate operator console on port 4226 manages projects, application users, access keys, buckets and server driver switches. Publish a Project Studio SQLite JSON export to create empty tables, REST endpoints and realtime change streams.

## Backend Studio

The [Studio guide](services/platform/STUDIO.md) covers editable sandbox backends, read API previews, SQLite query comparisons, workflows, offline edits and a one-way SQLite to DuckDB mirror. An optional AI provider can suggest schemas and explain diagnostics. Operators review changes before applying them.

## Enterprise operations

The [enterprise guide](services/platform/ENTERPRISE.md) covers team access, audit exports, authenticator enrollment, security policies, resource monitoring and local SQLite recovery drills. Use the Enterprise tab in the operator console for administration.

## Developer tools

The [developer guide](services/platform/DEVELOPER.md) covers GraphQL, versioned JavaScript functions, signed webhooks, API testing and project switching. JavaScript, Python and native Dart/Flutter clients include sample code. Google and GitHub sign-in, email verification and password recovery require provider configuration.

## Enable a database

On the Welcome screen, find **Database switches** and search for a database type. All types start **OFF**. Turn one **ON**, then open a saved connection or choose **New connection**. Enabling a type does not start a connection. Disconnect active sessions in this window before switching the type off.

The desktop app or browser stores this preference locally. It controls connection attempts from that client. Managed deployments also require the operator to enable the driver on the server. Switching off a driver does not shut down the external database.

## Features

- **Query and explore data** with the SQL editor, query history, result grids and charts.
- **Design schemas** with table editors and entity-relationship diagrams. Compare schemas and preview migration SQL.
- **Move and protect data** with imports, exports, database transfers, read-only controls and scheduled backups.
- **Build offline with Project Studio** using starter templates for SQLite, PostgreSQL and MySQL. Edit tables and relationships, build SELECT queries, and export SQL, data quality checks or a draft OpenAPI contract. Review exported scripts before running them against a live database.
- **Get AI assistance** with SQL and database tasks. Review proposed changes before approving them.

## Welcome screen

Choose a mode to customize shortcuts and AI guidance. Switching modes preserves database permissions.

| Mode | Shortcuts and guidance |
| --- | --- |
| Beginner | Start with Project Studio and get step-by-step instructions. |
| Developer | Open SQL queries or Project Studio and get guidance on APIs and migrations. |
| Enterprise | Open backup settings or create a connection and get guidance on monitoring, security and recovery. |

## License

Universal Database is based on DBX and distributed under the [Apache License 2.0](LICENSE). See [NOTICE](NOTICE) for attribution.
