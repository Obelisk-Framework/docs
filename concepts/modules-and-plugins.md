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

Framework PR #44 moves module/plugin server and client globs before their respective bootstrap scripts; PR #45 adds lifecycle callbacks on top of that load order. These changes require framework PRs #39 and #40 first. Dependency descriptors do not reorder the globs themselves; the lifecycle phase order described below is where plugin dependencies are applied.

## Registries and migrations

Lua cannot enumerate resource directories, so `obelisk registry:generate` scans `modules/` and `plugins/` and writes sorted `registry.json` files. Bootstrap reads these registries to run each listed module's and plugin's `server/migrations.json` entries. Script loading is controlled by the manifest globs, not by the registries: a registry entry does not enable or disable a plugin's scripts. With framework PR #44, the plugin registry also determines which plugin descriptors bootstrap validates. With PR #45, both registry files are required at startup, and their entries determine which components receive lifecycle callbacks.

Run the generator after adding or removing a module/plugin directory and before starting the server. In the Docker setup, run it on the host from the framework repository because that mount is read-only inside FXServer.

On framework main, migrations run in this order: core, modules in registry order, then plugins in registry order. With PR #44, plugin migrations use the dependency-first order resolved from descriptors. A migration failure aborts the remaining bootstrap work. The current bootstrap explicitly runs the core `DefaultActionsSeeder`; it does not automatically discover module or plugin seeder files. If you scaffold a module/plugin seeder, wire it into your own startup code or the appropriate bootstrap path.

## Plugin dependencies

Framework PR #44 adds `plugin.json` descriptors. The current `make:plugin` generator writes this shape in the plugin directory:

```json
{
  "name": "my_plugin",
  "frameworkMajor": 1,
  "dependencies": { "modules": ["oblsk_items"], "plugins": ["oblsk_inventory"] },
  "optionalDependencies": { "modules": [], "plugins": [] }
}
```

With PR #44, bootstrap verifies the descriptor name, checks hard module/plugin dependencies against the generated registries, and rejects plugin dependency cycles. It resolves hard and installed optional plugin dependencies in dependency-first order; modules remain in registry order. A missing optional plugin is skipped. `frameworkMajor`, when present, must match the core major version. A missing descriptor is treated as a legacy plugin with no dependencies. The format accepts `optionalDependencies.modules`, but this version does not use that field for validation or ordering.

These dependencies are framework package metadata, not Cfx resource dependencies. They do not affect script glob evaluation. A matching module/plugin file can load even when its package is absent from a registry; that package then has no migration, descriptor validation, or lifecycle participation. Regenerate and deploy both registry files whenever a package directory is added or removed.

## Module and plugin lifecycle

Framework PR #45 adds `LifecycleService` for ordered server startup and shutdown. The API is available only with the prerequisite stack (#39, #40, #44, then #45). Register callbacks at script load, and match the name to the module/plugin directory and registry entry:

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

## Vue routes

Module and plugin UIs are bundled into core's single Vue build. The router eagerly imports each `modules/*/web/routes.js` and `plugins/*/web/routes.js`; each file must export a default array of Vue Router route records. FXServer serves the compiled bundle through core's `ui_page` and `files` entries.

The current `make:plugin` Vue option creates a component and a package file, but it does not create `web/routes.js`. Add a route table to make the page reachable from the combined router. A plugin does not need its own `ui_page` or built `web/dist` directory.

## Scaffolding

The CLI creates directories and starter files, but some choices are incomplete or produce files that need manual wiring. Check the [CLI reference](/cli/index) before treating generated output as load-ready. In particular, current action/policy templates use a raw `source` argument even though the runtime passes a `Player` object, and `make:interaction` writes into an unlisted manifest tier. Core does not discover and call arbitrary service `initialize()` methods; with PR #45, call the code you need from an explicitly registered lifecycle callback.
