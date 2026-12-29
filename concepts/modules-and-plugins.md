# Modules & Plugins

Obelisk groups feature code into `modules/` and `plugins/` inside the framework resource.

- `modules/` holds first-party framework features.
- `plugins/` holds project-specific or third-party features.

Both can define Lua models, services, actions, migrations, and Vue routes. Plugin files also have a server `policies/` manifest tier; modules currently have no such tier, so generated module policy files are not loaded automatically. They share the `core` resource's Lua runtime and globals, so service dependencies and initialization order are conventions enforced by the root manifest and its load-path checks.

## Runtime layout

The framework repository is mounted as one FXServer resource named `core`. Its root `fxmanifest.lua` explicitly loads core scripts, then loads module and plugin scripts through tiered globs. Modules and plugins do not start as separate FXServer resources; only genuinely separate resources such as `oblsk_connector` have their own `fxmanifest.lua` and `ensure` line.

The server load order is approximately:

1. ORM dialects, database, query builder, schema, and models.
2. Core configuration, storage, services, policies, traits, and server bootstrap.
3. Module files in manifest tiers: models, adapters, services, actions, commands, then top-level server Lua files.
4. Plugin files in manifest tiers: models, extensions, services, policies, actions, commands, config, seeders, then top-level server Lua files.

Client and shared code also have explicit tiered entries. FXServer expands each manifest entry independently, so overlapping entries can execute a file twice. `tests/manifest_spec.lua` checks coverage, duplicate paths, and load-time global ordering. When adding a new script subdirectory, update the root manifest and run the manifest check; files under an unlisted tier will not load.

The current server manifest does not have `modules/*/server/interactions/` or `plugins/*/server/interactions/` tiers. The current `make:interaction` command writes there, so that generated file is not loaded unless you add a matching manifest entry or move its registration into a loaded server file. The module server manifest also has no `policies/` tier; plugin policies do have one.

## Registries and migrations

Lua cannot enumerate resource directories, so `obelisk registry:generate` scans `modules/` and `plugins/` and writes sorted `registry.json` files. Bootstrap reads these registries to run each listed module's and plugin's `server/migrations.json` entries. Script loading is controlled by the manifest globs, not by the registries: a registry entry does not enable or disable a plugin's scripts.

Run the generator after adding or removing a module/plugin directory and before starting the server. In the Docker setup, run it on the host from the framework repository because that mount is read-only inside FXServer.

Migrations run in this order: core, modules in registry order, then plugins in registry order. A migration failure aborts the remaining bootstrap work. The current bootstrap explicitly runs the core `DefaultActionsSeeder`; it does not automatically discover module or plugin seeder files. If you scaffold a module/plugin seeder, wire it into your own startup code or the appropriate bootstrap path.

## Plugin descriptors

`obelisk make:plugin` creates a `plugin.json` descriptor. The CLI derives `frameworkMajor` from the root `fxmanifest.lua`. Hard dependencies must name installed modules or plugins; missing optional dependencies are allowed. Installed plugin dependencies are checked for cycles and returned in dependency-first order. Existing plugins without a descriptor remain loadable.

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

The CLI creates directories and starter files, but some choices are incomplete or produce files that need manual wiring. Check the [CLI reference](/cli/index) before treating generated output as load-ready. In particular, current action/policy templates use a raw `source` argument even though the runtime passes a `Player` object; `make:interaction` writes into an unlisted manifest tier; and service `initialize()` methods are not called by a plugin lifecycle manager.
