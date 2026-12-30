# Modules & Plugins

Obelisk groups feature code into `modules/` and `plugins/` inside the framework resource.

- `modules/` holds first-party framework features.
- `plugins/` holds project-specific or third-party features.

Both can define Lua models, services, actions, migrations, policies, and Vue routes. They share the `core` resource's Lua runtime and globals. The root manifest loads package scripts before bootstrap, while `LifecycleService` provides ordered module and plugin startup callbacks.

## Runtime layout

The framework repository is mounted as one FXServer resource named `core`. Its root `fxmanifest.lua` loads core scripts, then module and plugin scripts through recursive globs. Modules and plugins do not start as separate FXServer resources; only genuinely separate resources such as `oblsk_connector` have their own `fxmanifest.lua` and `ensure` line.

The server load order is approximately:

1. ORM dialects, database, query builder, schema, and models.
2. Core services, configuration, models, policies, and traits.
3. Module server scripts, then plugin server scripts.
4. Core server bootstrap, after module and plugin scripts have loaded.

Client and shared code have separate entries. Module and plugin client scripts load before client bootstrap. The manifest uses recursive module and plugin globs; files under these paths load without a new entry for each subdirectory. FXServer expands each manifest entry independently, so overlapping entries can execute a file twice. `tests/manifest_spec.lua` checks coverage, duplicate paths, and load-time global ordering.

Plugin dependency descriptors do not reorder manifest globs. They determine plugin lifecycle order; plugin migrations use their own name-based ordering described below.

## Registries and migrations

Lua cannot enumerate resource directories, so `obelisk registry:generate` scans `modules/` and `plugins/` and writes sorted `registry.json` files. Bootstrap requires both registries, validates plugin descriptors, and uses them to select migration packages and lifecycle participants. Script loading is controlled by manifest globs, not registries: a registry entry does not enable or disable a package's scripts. A package can therefore have matching files that load even when it is absent from a registry, but it will not receive migrations or lifecycle callbacks.

Run the generator after adding or removing a module/plugin directory and before starting the server. In the Docker setup, run it on the host from the framework repository because that mount is read-only inside FXServer.

Migrations run core first, then modules in registry order, then plugin migrations merged globally by migration name. Equal plugin migration names use plugin package order, then their listed order within that package. Each plugin's migration names must be lexically sorted; an unsorted package list fails bootstrap. This migration order is separate from dependency-first plugin lifecycle order. A migration failure aborts the remaining bootstrap work. The current bootstrap explicitly runs the core `DefaultActionsSeeder`; it does not automatically discover module or plugin seeder files. If you scaffold a module/plugin seeder, wire it into your own startup code or a lifecycle callback after the database is ready.

## Plugin dependencies

Each plugin can include a `plugin.json` descriptor. The `make:plugin` generator writes this shape in the plugin directory:

```json
{
  "name": "my_plugin",
  "frameworkMajor": 1,
  "dependencies": { "modules": ["oblsk_items"], "plugins": ["oblsk_inventory"] },
  "optionalDependencies": { "modules": [], "plugins": [] }
}
```

Bootstrap verifies the descriptor name, checks hard module and plugin dependencies against the generated registries, and rejects plugin dependency cycles. It resolves hard and installed optional plugin dependencies in dependency-first order for lifecycle callbacks; modules remain in registry order. A missing optional plugin is skipped. `frameworkMajor`, when present, must match the core major version. A missing descriptor is treated as a legacy plugin with no dependencies. The format accepts `optionalDependencies.modules`, but that field is not used for validation or ordering.

These dependencies are framework package metadata, not Cfx resource dependencies. They do not affect script glob evaluation. A matching module/plugin file can load even when its package is absent from a registry; that package then has no migration, descriptor validation, or lifecycle participation. Regenerate and deploy both registry files whenever a package directory is added or removed.

## Module and plugin lifecycle

`LifecycleService` coordinates ordered server startup and shutdown for registered modules and plugins. Register callbacks at script load, and match the name to the module/plugin directory and registry entry:

```lua
LifecycleService.register('plugin', 'my_plugin', {
  register = function(context, name, kind)
    -- Before schema creation and migrations.
  end,
  boot = function(context)
    -- After migrations and database readiness.
  end,
  start = function(context)
    -- After scheduler and weather startup.
  end,
  stop = function(context)
    -- During core shutdown.
  end,
})
```

The callback signature is `(context, name, kind)`; context contains ordered `modules` and `plugins` arrays. `register` runs before schema creation/migrations, `boot` after migrations and database readiness, and `start` after the scheduler and weather services start. `stop` runs once in reverse lifecycle order when core stops. Modules use registry order; plugins use dependency-first order from `plugin.json`. An error or explicit `false` from a startup callback fails framework readiness. Registration closes after the register phase completes. Only packages listed in the registries receive lifecycle callbacks.

## Plugin descriptors

`obelisk make:plugin` creates a `plugin.json` descriptor. The CLI derives `frameworkMajor` from the root `fxmanifest.lua`. Hard dependencies must name installed modules or plugins; missing optional dependencies are allowed. Installed plugin dependencies are checked for cycles and resolved in dependency-first order for lifecycle callbacks. Migration tasks use global plugin migration-name order. Existing plugins without a descriptor remain loadable.

```json
{
  "name": "ExamplePlugin",
  "frameworkMajor": 1,
  "dependencies": { "modules": ["oblsk_items"], "plugins": [] },
  "optionalDependencies": { "modules": [], "plugins": ["oblsk_garage"] }
}
```

Core does not require `oblsk_items` to start. A plugin that needs it should declare the module in `dependencies.modules`; `oblsk_items` gathers plugin binding requirements during its register phase and checks assigned bindings after migrations.

## Lifecycle callbacks

Server modules and plugins can register ordered callbacks with `LifecycleService.register(kind, name, hooks)`. `register` callbacks run before migrations, `boot` after the database becomes ready, and `start` after core scheduler and weather startup. `stop` callbacks run in reverse module/plugin dependency order.

```lua
LifecycleService.register('plugin', 'ExamplePlugin', {
    register = function(context) end,
    boot = function(context) end,
    start = function(context) end,
    stop = function(context) end,
})
```

Each callback receives a shared context with the ordered module and plugin names, followed by its own component name and kind. These hooks are separate from `Obelisk.ready(callback)`, which notifies application code after startup completes. The lifecycle service does not discover and call service `initialize()` methods. A startup callback that throws or returns `false, reason` fails framework startup and rejects new connections.

## Vue routes

Module and plugin UIs are bundled into core's single Vue build. The router eagerly imports each `modules/*/web/routes.js` and `plugins/*/web/routes.js`; each file must export a default array of Vue Router route records. FXServer serves the compiled bundle through core's `ui_page` and `files` entries.

The current `make:plugin` Vue option creates a component and a package file, but it does not create `web/routes.js`. Add a route table to make the page reachable from the combined router. A plugin does not need its own `ui_page` or built `web/dist` directory.

## Scaffolding

The CLI creates directories and starter files, but some choices are incomplete or produce files that need manual wiring. Check the [CLI reference](/cli/index) before treating generated output as load-ready. In particular, current action/policy templates use a raw `source` argument even though the runtime passes a `Player` object. Core does not discover and call arbitrary service `initialize()` methods; call the code you need from an explicitly registered lifecycle callback.
