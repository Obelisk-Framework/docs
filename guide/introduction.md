# Introduction

Obelisk is a framework for building [FiveM](https://fivem.net) roleplay servers. Its core resource is written in Lua, includes one Vue 3 NUI application, and persists data through a companion connector backed by MySQL/MariaDB or PostgreSQL.

## Why Obelisk

FXServer's Lua runtime has no database driver, so Obelisk pairs its Lua ORM with `oblsk_connector`, a separate FiveM resource with a Node.js sidecar. The ORM supports MySQL and PostgreSQL through one API; see [ORM](/concepts/orm) for dialect and connector requirements.

The framework also includes a CLI for scaffolding modules, plugins, models, migrations, actions, and policies. Some generated files are starting points that need manual registration or runtime wiring; the [CLI reference](/cli/index) documents those limits alongside each command.

## Runtime layout

The framework repository is mounted as the `core` FiveM resource. Core services, the Vue NUI, first-party modules, and project plugins all load inside that resource. Modules and plugins do not get a separate resource or their own `fxmanifest.lua`; the root manifest lists the source tiers that load. `oblsk_connector` is a separate resource because it runs the database sidecar.

- **`core/`** — the framework resource, including the ORM, core services, `web/` NUI source, CLI, modules, and plugins.
- **`modules/`** — first-party modules maintained with the framework. Implemented modules include accounts, characters, doors, items, jobs, organizations, preferences, vehicles, and voice.
- **`plugins/`** — framework-bundled and project-specific extensions, such as inventory, banking, character selection, and hunting.
- **`oblsk_connector/`** — the companion resource and Node.js process that issues database queries.
- **`infrastructure/`** — a separate repository containing Docker Compose, FXServer setup scripts, and server configuration.

The names above describe source directories and resource responsibilities. At runtime, the modules and plugins are bundled into `core`; only `core` and `oblsk_connector` are separate FiveM resources in the standard setup.

## Next steps

Continue to [Installation](/guide/installation) to set up framework development or run an FXServer instance.
