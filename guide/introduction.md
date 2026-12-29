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

## Runtime startup and readiness

The server `core` resource runs bootstrap after its Lua scripts load. Bootstrap initializes the configured database connector, validates the required module and plugin registries and plugin descriptors, runs lifecycle registration, creates schema, and applies migrations. After migrations, it runs lifecycle boot callbacks and starts core services; lifecycle start callbacks run after scheduler and weather startup. Start the configured database resource before `core`; when using `oblsk_connector`, make sure its Node.js sidecar reports ready too. Startup fails if no supported connector is available.

Use `Obelisk.ready` when server or client code needs to wait for startup:

```lua
Obelisk.ready(function(ready, failureReason)
    if not ready then
        print('Obelisk startup failed: ' .. tostring(failureReason))
        return
    end

    -- Use the services required by this startup phase.
end)
```

On the server, `ready` means the complete server bootstrap succeeded. On the client, it means that client's local bootstrap finished; it does not report server readiness. `Obelisk.isReady()` remains false while startup is pending and after failure, so use the callback's first argument to tell failure from work still in progress. Server connections are held until startup settles and rejected if bootstrap fails. Readiness settles once per resource start; restart the resource to retry a failed startup.

## Next steps

Continue to [Installation](/guide/installation) to set up framework development or run an FXServer instance.
