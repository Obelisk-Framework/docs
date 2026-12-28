# Plugin Standards

> **Source version:** This handbook follows a local framework worktree that is ahead of the public `main` branch. Some APIs shown here may not exist in the public branch yet. Check the source version installed on your server before copying an example.

Start a standalone plugin repository from [HELITS-Development/plugin_template](https://github.com/HELITS-Development/plugin_template). Prefix the standalone repository name with `plugin_`, for example `plugin_oblsk_catalog`. When installed in a framework checkout, its directory under `plugins/` is a bundled plugin key; it is not a separate FiveM resource.

Every plugin README must include at least one screenshot, GIF, or video showing the plugin. Use a GIF or video when a screenshot cannot show the interaction. Keep the media in the plugin repository and link it from the README with a relative path.

## Runtime contract

A plugin is loaded by the framework resource's root `fxmanifest.lua`.

- Do not add a nested `fxmanifest.lua` or a separate `ensure` line for a plugin.
- Do not add cross-resource `exports.<plugin>` calls between bundled plugins. They share the server Lua environment; call a service global directly.
- The root manifest has explicit tiers. Files in a new server or client subdirectory do not load until that tier is in the manifest.
- Load order is by tier, with plugin top-level `server/*.lua` and `client/*.lua` entries loaded after service/action tiers. Do not rely on a lifecycle manager calling service `initialize()`; the framework does not discover and invoke those methods.
- A generated registry entry tells bootstrap which plugin directories to visit; each plugin's `server/migrations.json` lists its migrations. Its Lua scripts are loaded by the manifest. These are separate mechanisms.

The root manifest currently covers shared Lua, server models/extensions/services/policies/actions/commands/Config/seeders and top-level scripts, plus client services and top-level scripts. Use existing tier names and casing. The current manifest has no `server/interactions/` or `client/actions/` plugin tier. Keep registration in a loaded `main.lua` or add a deliberate manifest tier.

## Suggested layout

~~~text
plugins/oblsk_catalog/
├── README.md
├── shared/
│   └── config.lua
├── server/
│   ├── models/
│   ├── services/
│   ├── policies/
│   ├── actions/
│   ├── migrations.json
│   ├── migrations/
│   └── main.lua
├── client/
│   ├── services/
│   └── main.lua
└── web/
    ├── routes.js
    └── Catalog.vue
~~~

Only add directories you need. The full current server tiers are defined in the root manifest. A module or plugin UI is included in the core Vue build; it does not have a private `ui_page` or output directory.

## Loading and migrations

Run the registry generator from the framework repository root after adding or removing plugin directories:

~~~bash
npm run cli -- registry:generate
~~~

The generator writes sorted module/plugin registries. Docker mounts can be read-only, so generate the registry on the host before restarting FXServer.

Add migration names to the plugin's `server/migrations.json`. Bootstrap runs core migrations, module migrations, then plugin migrations. A migration failure stops bootstrap before the ready banner. Migration source files are loaded by `MigrationService`, not by a manifest glob.

Files under `server/seeders/` are manifest-loaded Lua chunks, but the core bootstrap does not automatically discover plugin seeders. Call the seeder from your plugin startup code after the database is ready, and make that startup safe to repeat. Plugin boot chunks may load before database initialization completes.

The `make:plugin` CLI creates starter files. It does not wire every choice into runtime behavior: inspect the [CLI reference](/cli/index) and the [modules and plugins guide](/concepts/modules-and-plugins) before relying on generated output.

## NUI routes

Export a default array from `web/routes.js`; the combined router eagerly imports route files under module and plugin web folders.

~~~js
export default [
  {
    path: '/Catalog',
    name: 'Catalog',
    component: () => import('./Catalog.vue'),
  },
]
~~~

Use the shared Obelisk singleton in Vue and the client `WebView` service for Lua callbacks and messages. Build the Vue app from the framework repository's `web/` directory. Do not create a plugin-specific `ui_page` or `web/dist`.

## Events and trust boundaries

Obelisk event names are plain strings; the wrapper does not add a plugin namespace. Give every custom event a stable prefix and use names that describe direction or purpose, such as `catalog:client:search` and `catalog:server:results`.

On the server, `Obelisk.onClient(name, fn)` calls `fn(player, ...)` with the registered Player as its first argument. Do not treat the Lua global `source` as the durable caller identity across asynchronous work; capture `player:getSource()` when a downstream API requires the numeric source.

Assume NUI and client event payloads can be modified. Derive caller identity from Player, then validate ownership, permission, distance, amount, and current database state on the server. Use the secure Obelisk event helpers for client/server traffic that needs session-derived event names, but keep server authorization checks.

Use `ActionService.register(actionId, handler, options)` for server actions. Attach action policies by string action id. Persisted interaction policies use the interactions row id; temporary live interaction ids are not policy keys.

## Data and external resources

- Use models and the query builder for standard reads and writes. Use parameterized values for raw SQL.
- Use `Database.transaction` for atomic multi-statement writes. The selected connector needs a native `transactionSync` adapter (`oblsk_connector`, `oxmysql`, `ghmattimysql`, or a compatible resource selected with `db_connector`). Only `oblsk_connector` enforces `expectedAffectedRows`; other adapters reject guarded batches before dispatch. Do not emulate transactions with separate pooled queries or retry unknown outcomes.
- Put schema changes in migrations and preserve old data during upgrades.
- Treat connector and framework calls as explicit dependencies. Use `exports` only for genuinely separate resources such as `oblsk_connector` or `screencapture`.

## Review checklist

- README explains purpose, installation/configuration, dependencies, and includes a screenshot, GIF, or video.
- Standalone repository has the `plugin_` prefix and starts from the canonical template.
- Runtime code uses manifest-covered directories and has no nested resource manifest.
- Event handlers validate client input and scope records to the resolved player.
- Migrations are listed and safe to run on existing data.
- Vue route file default-exports an array and is built by the combined web app.
- Plugin/module specs run from the framework test script or are documented as manual checks.
- Registry generation is included when the plugin directory set changes.
