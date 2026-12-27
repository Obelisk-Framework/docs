# Existing Modules and Plugins

The framework checkout includes first-party modules and plugins that you can inspect for real usage patterns. Their directories are loaded inside the `core` FiveM resource by tiers in the root `fxmanifest.lua`; they do not each have a nested `fxmanifest.lua`. The module and plugin `registry.json` files identify migration directories for bootstrap, not which Lua files the manifest loads. See [Modules & Plugins](/concepts/modules-and-plugins) for the distinction.

## Modules

Implemented first-party modules include `oblsk_accounts`, `oblsk_characters`, `oblsk_doors`, `oblsk_items`, `oblsk_jobs`, `oblsk_organizations`, `oblsk_preferences`, `oblsk_vehicles`, and `oblsk_voice`.

`oblsk_items` is a compact example of a module service and action pipeline. Its `server/actions/ItemActions.lua` registers the built-in item actions, and its handlers receive a `Player`. `ItemService.use(player, item)` sends each configured action through `ActionService.execute(player, actionId, data)`. See the [Items module notes](/modules/items) for the current behavior and gaps.

## Plugins

The checkout includes plugins for inventory, banking, character selection, hunting, shops, vehicles, admin tools, and other gameplay systems. Useful source examples include:

- **`plugins/oblsk_character-selection/server/main.lua`** handles client requests with `Obelisk.onClient('character-selection:create', function(player, attributes) ...)`. It uses the `Player` wrapper for client replies and calls `player:getSource()` when a service needs the numeric FiveM source.
- **`plugins/oblsk_inventory/server/main.lua`** registers actions with `ActionService.register('inventory:open', function(player) ...)`, opens UI with `WebView.openPage(player, '/Inventory')`, and uses `player:emit(...)` for client updates. Its persistence logic lives in `server/services/InventoryService.lua`; there is no `server/models/Inventory.lua` in this plugin.
- **`plugins/oblsk_hunting/server/main.lua`** is another example of plugin actions and services wired into the shared framework.

The Vue router includes plugin/module route files matching `web/routes.js`. A plugin that adds UI needs to export routes in that file and include the relevant component in the core NUI build. The `make:plugin` Vue scaffold currently creates a component and package metadata but does not create `routes.js` or register a standalone UI page.

Use these repositories as examples of current conventions, and check the [service reference](/concepts/services) for the contracts used by net events, action handlers, policies, notifications, and player wrappers.

## Purchasable Plugins

These plugins are sold separately from the framework. Browse the [Obelisk Tebex store](https://obelisk-plugins.store/) for current pricing and availability.
