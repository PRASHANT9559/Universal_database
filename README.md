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

## Enable a database

On the Welcome screen, find **Database switches** and search for a database type. All types start **OFF**. Turn one **ON**, then open a saved connection or choose **New connection**. Enabling a type does not start a connection. Disconnect active sessions in this window before switching the type off.

The desktop app or browser stores this preference locally. It controls connection attempts from that client. Other clients, direct API access, background jobs and external database servers operate independently.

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
