# Installation

Obelisk separates framework source from the server runtime stack:

- [Framework](https://github.com/Obelisk-Framework/framework) contains the core FiveM resource, Vue NUI, tests, and CLI.
- [Infrastructure](https://github.com/Obelisk-Framework/infrastructure) contains Docker Compose, FXServer setup scripts, and the server configuration template.
- [oblsk_connector](https://github.com/Obelisk-Framework/oblsk_connector) bridges the Lua ORM to MariaDB or PostgreSQL.

Choose framework development if you only need the CLI and tests. Use the infrastructure path to run an FXServer instance.

## Framework development

### Requirements

- Git
- Node.js and npm
- Lua 5.4 for the test suite

Clone the framework and install dependencies:

~~~bash
git clone https://github.com/Obelisk-Framework/framework.git framework
cd framework
npm ci
node cli/index.js --help
npm test
~~~

The CLI is also available through npm scripts:

~~~bash
npm run cli -- make:module MyFeature
npm run cli -- registry:generate
~~~

Run generators from the framework repository root. Generated paths are relative to the current working directory. See the [CLI reference](/cli/index) for commands and generated-file limits.

## Run a FiveM server with Docker

### Requirements

- Git
- Docker with Docker Compose
- Node.js and npm for the framework tools and connector sidecar
- A FiveM server license key from [Cfx.re Keymaster](https://keymaster.fivem.net/)

### 1. Clone the repositories

From a new infrastructure checkout:

~~~bash
git clone https://github.com/Obelisk-Framework/infrastructure.git obelisk
cd obelisk

git clone https://github.com/Obelisk-Framework/framework.git core
git clone https://github.com/Obelisk-Framework/oblsk_connector.git oblsk_connector
npm ci --prefix core
npm ci --prefix oblsk_connector
~~~

The published infrastructure setup described here uses a host checkout named `core` and mounts it into FXServer as the `core` resource. The Compose configuration included with this source tree mounts `./framework` instead. Both layouts must mount the repository containing `fxmanifest.lua`, `core/`, `modules/`, and `plugins/` at the FXServer resource path named `core`. The outer source wrapper's `core/` directory is not the framework resource root.

### 2. Build the registry and NUI

The framework and connector mounts are read-only in Docker. Generate registries and build Vue assets on the host before starting FXServer:

~~~bash
npm --prefix core run cli -- registry:generate
npm ci --prefix core/web
npm run build --prefix core/web
~~~

The same commands work with a checkout named `framework` by replacing the `core` path with `framework`. Run registry generation after adding or removing any plugin/module directory. Rebuild the NUI after changing a Vue component or route.

### 3. Configure the server

Copy the example configuration and environment file:

~~~bash
cp server.cfg.example server.cfg
cp .env.example .env
~~~

Replace the example database passwords in `.env` and the placeholder `sv_licenseKey` value in `server.cfg`. Keep both files private; the local `server.cfg` and `.env` should not be committed. Set the connection string password to the same database password and keep `db_driver` aligned with the chosen database.

The example config also has `ensure screencapture`. If that separate resource is not installed, comment out that line until it is available. Keep `ensure oblsk_connector` before `ensure core`.

The FXServer container downloads the recommended Linux artifact when `fxserver/` is empty. To download or update it explicitly on Linux or WSL:

~~~bash
./scripts/update-fivem-server.sh
~~~

The script requires `curl`, `jq`, and `tar` with XZ support.

### 4. Start with MariaDB

The profiles are required; Compose does not start a database profile unless you name it.

~~~bash
docker compose --profile mariadb up --build mariadb fxserver
~~~

This starts MariaDB and FXServer. The FXServer entrypoint also starts the connector's Node.js sidecar and passes it a process-scoped authentication token. Open txAdmin at `http://localhost:40120`. FiveM traffic uses TCP and UDP port `30120`.

Database ports are bound to loopback in the provided Compose file. In production, remove the host database port binding if host-side access is not required.

### Switch to PostgreSQL

Set both the connection string and driver in `server.cfg`:

~~~cfg
set mysql_connection_string "postgres://obelisk:your_password@postgres:5432/fivem"
set db_driver "postgres"
~~~

Start PostgreSQL and FXServer under its profile:

~~~bash
docker compose --profile postgres up --build postgres fxserver
~~~

Do not start MariaDB alongside PostgreSQL. The profile chooses the database container; `db_driver` chooses the ORM dialect. PostgreSQL requires `oblsk_connector`. See [ORM dialects](/concepts/orm#dialects).

## Update an installation

Follow [Deployment](/guide/deployment) for the backup-first upgrade sequence. Avoid upgrading the framework, connector, and database independently without checking their compatibility.
