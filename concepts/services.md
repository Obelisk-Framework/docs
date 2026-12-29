# Services

Services are Lua tables exposed as globals. Core files are listed explicitly in `fxmanifest.lua` in dependency order; the root manifest loads them before module and plugin server scripts, then runs server bootstrap after those package scripts have loaded. Each loaded file runs its top-level code, and modules/plugins can also register ordered callbacks with `LifecycleService`, which runs explicit callbacks in startup order and reverse order on shutdown. It does not discover or call arbitrary service `initialize()` or `shutdown()` methods. Services that need player cleanup register their own `playerDropped` handler.

This shared-resource layout lets code call core services directly. It also makes load order part of the interface, so a new core dependency or script location outside the module/plugin globs must be reflected in the manifest and its load-order checks.

## Event naming

Every FiveM net event (`RegisterNetEvent`/`TriggerEvent`/`TriggerServerEvent`/`TriggerClientEvent`) and every NUI name (`SendNUIMessage`'s `eventname` field, `RegisterNUICallback`) follows one shape:

```
<plugin-or-module>:<server|client>:<action>
```

- **`<plugin-or-module>`**: the owning plugin/module slug, e.g. `character-selection`. Core's own built-in services (Notification, Progress, Interaction, and the rest) use `core`.
- **`<server|client>`**: the side that *sends* the event, not the side that handles it. A server broadcast like `core:server:notification-show` is registered with `RegisterNetEvent` on the client but sent with `core` as the sender context, since that's where `TriggerClientEvent` is called. This also keeps a request and its matching push from colliding when they'd otherwise share a name: `core:server:keybinds-requestSync` (server telling clients to re-request) and `core:client:keybinds-requestSync` (a client's actual request) are two different, unambiguous strings, not one name overloaded for both directions.
- **`<action>`**: a single hyphenated action name, e.g. `notification-show`, `progress-cancel`.

NUI names get the same treatment, always with `client` as the middle segment, since NUI (the Vue webview) only ever talks to client-side Lua, never to the server directly: `core:client:progress-start` (a `SendNUIMessage` payload's `eventname`, sent as `{eventname = 'core:client:progress-start', args = {...}}` and picked up by the `Obelisk` JS singleton), `core:client:notification-dismissed` (a `RegisterNUICallback` name).

This is a naming convention only, not a validated/enforced one; nothing in the framework rejects an event name that doesn't match. `Hooks.registerHook`/`Hooks.runHook` names (`interaction:use`, `notification:sent`, etc.) are a separate, in-process pub/sub system, not FiveM net events, and don't follow this scheme.

## Obelisk

A shared wrapper (`core/shared/Obelisk.lua`, loaded on both server and client) around FiveM's raw event natives. It always takes the full event name string; the caller is responsible for the naming convention above.

- **`Obelisk.emit(eventName, ...)`** / **`Obelisk.on(eventName, callback)`**: local-only, same-side. `emit` is `TriggerEvent`; `on` is `AddEventHandler` only, deliberately without `RegisterNetEvent`, so a local-only event never becomes remotely triggerable by the other side just because you registered a handler for it. Both work on server or client.
- **`Obelisk.emitClient(eventName, player, ...)`** (server only): sends to one `Player`; `-1` is the only accepted numeric target and broadcasts to all clients.
- **`Obelisk.onClient(eventName, callback)`** (server only): the receiving half of a client's `emitServer`, registered via `RegisterNetEvent` + `AddEventHandler`. The callback gets the resolved `Player` as its first argument, followed by the client payload. Events without a registered player are dropped.
- **`Obelisk.emitServer(eventName, ...)`** (client only): `TriggerServerEvent`.
- **`Obelisk.onServer(eventName, callback)`** (client only): the receiving half of a server's `emitClient`; callback arguments are the server payload, with no Player argument.

Calling a wrong-side method (e.g. `Obelisk.emitClient` from client code) throws `'Obelisk.<name> can only be called from the <side>'` immediately, rather than silently misbehaving. `core/shared/Obelisk.lua` picks the right set of methods once at load time via `IsDuplicityVersion()`.

```lua
-- server
Obelisk.emitClient('core:server:interaction-syncAll', player, InteractionService.getAll())
Obelisk.onClient('core:client:interaction-use', function(player, interactionId)
    InteractionService.use(player, interactionId)
end)

-- client
Obelisk.onServer('core:server:interaction-syncAll', function(interactions)
    InteractionService.interactions = interactions
end)
Obelisk.emitServer('core:client:interaction-use', interactionId)
```

Server net-event callbacks receive a `Player`, not the raw FiveM source number. Call `player:getSource()` only when a native or another service explicitly needs that number. `Obelisk.emitClient` and `NotificationService` take a `Player` (except the `-1` broadcast sentinel on `emitClient`).

## PlayerService

`PlayerService` creates a `Player` wrapper for each connection. `Obelisk.onClient` uses it to resolve incoming event sources. Use `PlayerService.get(source)` when starting from a numeric FiveM source, or `PlayerService.getAll()` to enumerate connected players. The wrapper exposes `getSource()`, `getName()`, `getIdentifier(type)`, `notify(data)`, and `emit(eventName, ...)`.

Players are added on `playerJoining` and removed on `playerDropped`. On a `core` resource restart, the service also re-registers already-connected players because FXServer does not fire `playerJoining` again for those sessions.

## WebView

`Obelisk.emit`/`emitClient`/`emitServer` cover networked events between server and client, but plugins also need to talk to the NUI (the Vue webview). That's what `WebView` is for. See [WebView & NUI](/concepts/webview) for the full API, the NUI message shape, the JS `Obelisk` singleton on the Vue side, and how to register a persistent overlay component.

## Hooks

A small in-process hook system (`core/server/Services/Hooks.lua`). Core loads the file before any action, interaction, notification, or death hook is invoked; plugin/module scripts can register callbacks while their chunks load.

- **`Hooks.registerHook(hookName, callback)`**: registers `callback` under `hookName`. Multiple callbacks can register under the same name; they run in registration order.
- **`Hooks.runHook(hookName, finalCallback, ...)`**: runs every callback registered under `hookName`, passing `...` to each, then calls `finalCallback(results)` once they've all finished. Non-`nil` results are collected in registration order.

Each callback can be synchronous or asynchronous:

- **Synchronous**: return a plain value directly. It's collected into `results` as-is.
- **Asynchronous**: return a `function(cb)`. `runHook` calls it and waits for `cb(result)` before moving to the next callback (or calling `finalCallback` if it was the last one). This is how a hook can, for example, run its own database query before contributing a result.

In the current runtime, callback errors are printed and the chain continues. Asynchronous callbacks have no timeout, and an error in a callback starter is not caught by the hook runner. A planned asynchronous hook update adds a five-second timeout, reports errors and timeouts as `false` results, ignores duplicate completion, and starts the callback in a Citizen thread so a yielding starter cannot block the timeout. That update is not available in the current framework release.

```lua
Hooks.registerHook('interaction:use', function(player, interaction)
    print(('[MyPlugin] %s used %s'):format(player:getName(), interaction.label))
    return true -- synchronous result
end)

Hooks.registerHook('action:before:open_stash', function(player, data)
    return function(cb)
        SetTimeout(100, function()
            cb(true) -- asynchronous result, via the callback
        end)
    end
end)
```

Hooks the built-in services already run, that a plugin/module can register against without modifying core:

- **`action:before:<actionId>`** / **`action:after:<actionId>`**: `ActionService.execute` checks attached action policies first, then runs before hooks, the handler, and after hooks. A before-hook result of `false` vetoes the handler. Hook arguments are `(player, data)`. The planned async hook update makes before-hook errors/timeouts veto the action; after-hook errors/timeouts do not undo a handler that succeeded. These outcome rules are not available in the current framework release.
- **`interaction:use`**: the current `InteractionService.use` emits this after dispatching a configured action, even when that action reports a denial or handler error. The planned async action update emits it only after a configured action succeeds; an interaction without an action still emits it after policy checks pass. The callback receives `(player, interaction)`.
- **`notification:sent`**: `NotificationService.notify` runs this for the target `Player` and notification payload.
- **`death:handle`**: `DeathService:handlePlayerDeath(player)` runs this hook and skips its default heal if a callback returns a truthy result. The current code defines this method, but no core event handler calls it automatically; a caller must invoke it.

## LifecycleService

`LifecycleService` provides ordered server startup and shutdown callbacks for registered modules and plugins. Package server scripts load before server bootstrap, so they can register callbacks before bootstrap begins.

Call `LifecycleService.register(kind, name, callbacks)` from a module/plugin server script. `kind` is `module` or `plugin`; `name` must match its directory and generated registry entry. Each callback receives `(context, name, kind)`; `context.modules` and `context.plugins` contain the ordered registry names.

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

Bootstrap runs `register` before schema creation and migrations, `boot` after migrations and database readiness, and `start` after the scheduler and weather services start. `stop` runs once in reverse lifecycle order when the core resource stops. Modules use registry order; plugins use dependency-first order from `plugin.json`. An error or explicit `false` from `register`, `boot`, or `start` fails framework readiness. Registration closes after the register phase completes. Components absent from the generated registries do not receive lifecycle callbacks.

## ActionService

A registry/dispatcher for named, server-executed operations — the thing keybinds, interactions, and UI events all funnel through.

The final-outcome APIs described below are planned and are not available in the current framework release. Today, `execute` returns `false` only when an action is missing; otherwise it returns `true` after dispatch begins, without exposing the later policy, hook, or handler outcome.

- **`ActionService.register(actionId, handler, options)`** — registers a handler with the shape `function(player, data)`. Re-registering an `actionId` prints a warning and overwrites it. Registrations made before database initialization are queued and persisted during bootstrap.
- **`ActionService.executeWithOutcome(player, actionId, data, callback)`** — the planned async outcome API. Calls `callback(ok, reason)` with the final outcome; `reason` is `ok`, `denied`, `veto`, or `error`. The callback may complete asynchronously while policy or hook work is pending.
- **`ActionService.execute(player, actionId, data)`** — under the planned async action contract, returns the final `ok, reason`, awaiting asynchronous policy and hook work when needed. It checks policies first, then before hooks, invokes the handler, and runs after hooks. A policy denial sends an error notification to a non-system player and does not call the handler. A before-hook veto returns `false, 'veto'`; a thrown handler error or explicit `false` handler result returns `false, 'error'`. After-hook errors/timeouts do not undo handler success. No attached policies means allowed.
- **`ActionService.get(actionId)`** — returns the registered `{id, handler, options}` entry or `nil`.
- **`ActionService.getAll()`** — returns the full registry table.
- **`ActionService.exists(actionId)`** — boolean.
- **`ActionService.unregister(actionId)`** — removes a registration.

The registered `core:client:action-execute` event dispatches into `ActionService.execute`; the keybind and interaction services also call it after resolving the connected `Player`. Action data comes from the caller, so handlers still need to validate the meaning and ownership of any supplied IDs.

```lua
local function requestStash(player, data)
    ActionService.executeWithOutcome(player, 'open_stash', data, function(ok, reason)
        if not ok then
            print(('open_stash failed: %s'):format(reason))
            return
        end

        print('Stash opened')
    end)
end
```

## InteractionService

A registry of spatial (coordinate + range) world interactions, used for things like "press E to open."

- **`InteractionService.register(data)`** — `data` is `{x, y, z, range, label, action, options}` (`range` defaults to `2.0`, `label` defaults to `'Interact'`, `action` is the `ActionService` action ID to trigger). Returns a numeric `interactionId` and broadcasts it to all clients (`core:server:interaction-add`) for client-side streaming.
- **`InteractionService.unregister(interactionId)`** — removes it and broadcasts `core:server:interaction-remove`.
- **`InteractionService.get(interactionId)`** / **`InteractionService.getAll()`**.
- **`InteractionService.getNearby(x, y, z, range)`** — returns enabled interactions within `range` (or the interaction's own configured range) of a point.
- **`InteractionService.update(interactionId, data)`** — merges fields into an existing interaction and re-broadcasts it.
- **`InteractionService.setEnabled(interactionId, enabled)`** — toggles an interaction and re-broadcasts it.
- **`InteractionService.use(player, interactionId)`** — server-side handler for a player using an interaction. It checks that the interaction exists and is enabled, then verifies the player's server-side position is within `range + 1.0`. It checks an interaction policy only when the live interaction came from a persisted `interactions` row (`registerFromDb`); dynamic interactions have no persisted policy ID. The current runtime runs `interaction:use` after action dispatch regardless of the action result. Under the planned async action contract, a configured action must succeed before the hook runs; an interaction without an action still runs the hook after policy checks pass.

Clients trigger use via the `core:client:interaction-use` net event; a fresh client requests the full registry via `core:client:interaction-requestAll`, answered with `core:server:interaction-syncAll`.

## PolicyService

Composable authorization middleware, backed by two database pivot tables — `action_policy` and `interaction_policy` — that attach named policies to a resource (an action ID or interaction ID).

- **`PolicyService.register(policyId, validator, options)`** — `validator` is `function(player, resource, config) -> allowed, reason`, where `resource` is `{type, id}`.
- **`PolicyService.attach(resourceType, resourceId, policyId, config)`** — `resourceType` is `'action'` or `'interaction'` (an allowlist; any other value errors). Upserts a row into `action_policy`/`interaction_policy` with the JSON-encoded `config`.
- **`PolicyService.detach(resourceType, resourceId, [policyId])`** — removes one attached policy, or all of them if `policyId` is omitted.
- **`PolicyService.getPolicies(resourceType, resourceId)`** — returns `{ {policyId, config}, ... }` read back from the pivot table.
- **`PolicyService.check(player, resourceType, resourceId, callback)`** — callback-based; calls `callback(allowed, reason)`. The current implementation completes synchronously, but callers should use the callback contract. No attached policies means allowed; the first validator that denies or errors denies the operation. An attached policy ID with no registered validator currently logs a warning and is skipped.
- **`PolicyService.checkSync(player, resourceType, resourceId)`** — synchronous equivalent that returns `allowed, reason`.

`ActionService.execute` and persisted-interaction dispatch call `PolicyService.check` before running action handlers. `PolicyService.attach` accepts only `'action'` and `'interaction'` resource types; dynamic interactions cannot have persisted interaction-policy rows.

## NotificationService

Sends notifications to the client's Vue 3 UI via NUI/net events.

- **`NotificationService.notify(player, data)`** — sends to one connected `Player`. `data` is `{type, title, description, duration, color}`; `type` defaults to `'default'`, `duration` to `5000` ms. It emits the existing `core:server:notification-show` event and runs the `notification:sent` hook. This service has no broadcast or numeric-source overload.
- **`NotificationService.success(player, title, description, [duration])`**
- **`NotificationService.error(player, title, description, [duration])`**
- **`NotificationService.warning(player, title, description, [duration])`**
- **`NotificationService.info(player, title, description, [duration])`**

Each of the four convenience wrappers just calls `notify` with the matching `type`. This matches the built-in item action in `modules/oblsk_items/server/actions/ItemActions.lua`:

```lua
NotificationService.success(player, 'Hunting', 'Action executed successfully!')
```

The `core:client:notification-show` event also resolves the sender to a `Player` before calling `NotificationService.notify`.

## ProgressService

Queue-based, per-player progress bars shown on the client via the Vue UI.

- **`ProgressService.start(source, data, onComplete, onCancel)`** — takes a numeric player source and returns `progressId` or `nil, reason`. `data` is `{label, duration, canCancel}` (`duration` defaults to `5000` ms and is capped at one day). The server owns the deadline and auto-completes it; callbacks receive the current `Player`.
- **`ProgressService.complete(player, progressId)`** / **`cancel(player, progressId)`** — trusted server calls that consume only progress owned by that Player. Server cancellation may bypass `canCancel`.
- **`ProgressService.cancelAll(source)`** / **`getActive(source)`** — take the numeric player source.

Progress state is cleared on `playerDropped`. Client completion/cancel events are requests: completion is accepted after the server deadline, and cancellation only when the progress is cancellable. The existing `core:client:progress-complete` and `core:client:progress-cancel` event names remain unchanged.

## KeybindService

Resolves the key bound to an action through a three-tier model: an action's declared default (`actions.options.default_key`, set by whichever plugin calls `ActionService.register`) → an account-level override → a character-level override. Overrides are stored in `oblsk_preferences` (key `keybind:<actionId>`, scoped `owner_type = 'account'|'character'`) via that module's `PreferenceService.getMerged` precedence pattern — there's no dedicated keybinds table. See `docs/superpowers/specs/2026-08-13-keybind-layering-design.md` for the full design.

- **`KeybindService.resolve(actionId, accountId, characterId)`** — resolves a single action's effective key: default → account override (if set) → character override (if set).
- **`KeybindService.resolveAll(accountId, characterId)`** — resolves every registered action, returning `{actionId -> key}`.
- **`KeybindService.setOverride(scope, ownerId, actionId, key)`** / **`clearOverride(scope, ownerId, actionId)`** — write/clear an override (`scope` is `'account'` or `'character'`; anything else raises an error).
- **`KeybindService.syncToClient(player)`** — resolves that player's account/character IDs and pushes the resolved `{actionId -> key}` map via `core:server:keybinds-sync`.
- **`KeybindService.handlePress(player, actionId)`** — verifies the action exists, then calls `ActionService.execute(player, actionId, {})`.

Clients report key presses via the `core:client:keybinds-pressed` net event and can request a re-sync via `core:client:keybinds-requestSync`; new players are synced automatically shortly after `playerJoining`. The client dispatch loop matches raw keyboard state (`IsRawKeyPressed`, not `IsControlJustPressed` — most keys have no native GTA5 control mapping) against the resolved map, skipping dispatch while the NUI has focus. The `oblsk_keybinds` plugin owns the rebind settings screen; it holds no keybind data of its own, just calls back into this service.

## EntityStreamerService

Budgeted, chunk-based spatial streaming for world entities (peds, objects, pickups, blips, markers) — spawns/despawns them per player based on position, so a plugin that wants ambient NPCs or props doesn't spawn/manage them itself. Backed by an `entities` table via the `Entity` model (`core/server/Models/Entity.lua`), with matching server (`core/server/Services/EntityStreamerService.lua`) and client (`core/client/Services/EntityStreamerService.lua`) halves.

- The world is divided into fixed 100-unit chunks (`EntityStreamerService.chunkSize`). Each player streams the chunks around their position, degrading through three tiers under budget pressure:
  - **Tier 1** (full) — the player's chunk plus all 8 neighbors (9 chunks).
  - **Tier 2** (degraded) — the player's chunk plus the one they're facing.
  - **Tier 3** (minimal) — the player's chunk only.

  Only peds/objects/pickups count against the global budget (`EntityStreamerService.entityBudget`, default `300`) — markers and blips are free. The highest tier that fits under budget wins, recalculated as players' active-chunk sets change (a chunk shared by two nearby players costs once, not twice).
- **Hysteresis** prevents flicker: a chunk only unloads once the player is 15 units past its boundary (not the instant they cross it), and a tier change only takes effect once 2 consecutive position updates (the 500ms client tick, so ~1s) agree on it.
- **Facing-direction precache**: the client reports its heading alongside position (re-sent only once it's turned more than 20°). The server derives the chunk one step past the facing chunk (`lookaheadChunk`) and pushes that chunk's entity models to the client ahead of time, so `RequestModel` has already streamed them in by the time the player's real chunk membership includes it — spawning becomes an instant `CreatePed`/`CreateObject` rather than a stall.
- **Local vs. networked entities** (`entities.networked` column): local-only entities (ambient dressing) are spawned independently and privately by every client with the chunk active. Networked entities (anything another player must see identically, e.g. a shared prop) spawn once — whichever client's active-chunk set first includes them becomes the owner (`EntityStreamerService.networkedOwners`, cleared on that owner's disconnect) — then FiveM/OneSync handles visibility and ownership migration to everyone else automatically; no hand-rolled handoff protocol.

Server API:

- **`EntityStreamerService.register(entityType, entityData)`** — registers an entity (`entityType` one of `ped`/`object`/`pickup`/`marker`/`blip`; `entityData` needs `x`/`y`/`z` plus type-specific fields, e.g. `scenario`/`freeze`/`invincible` for peds, `pickupType`/`amount` for pickups, `sprite`/`color`/`scale`/`label` for blips, `markerType`/`scaleX,Y,Z`/`r,g,b,a` for markers). Returns an `entityId`. Currently only called by `init()` at boot, which loads every enabled `entities` row — nothing in the framework registers one at runtime yet, so adding an entity means inserting a row and restarting the resource (or calling `register` directly from your own code for an immediate, unpersisted spawn).
- **`EntityStreamerService.unregister(entityType, entityId)`** — removes an entity and broadcasts its removal to whichever players have it loaded.
- **`EntityStreamerService.getChunkEntityRecords(chunkKey)`** — flat array of `{entityId, entityType, data}` for everything currently in a chunk.

```lua
Entity:create({
    entity_type = 'ped',
    model = 'a_m_y_business_01',
    x = 215.4, y = -810.2, z = 30.7, heading = 90.0,
    networked = false,
    enabled = true,
    data = { scenario = 'WORLD_HUMAN_STAND_IMPATIENT' },
})
-- picked up by EntityStreamerService.init() on the next resource restart
```

On the client, `Obelisk.onClient('core:server:streamer-entityAdd', ...)` / `-entityRemove` spawn/despawn entities via natives (`CreatePed`, `CreateObject`, `CreatePickup`, `AddBlipForCoord`; markers have no handle and are just redrawn every frame). A background thread reports the local player's position and facing heading every 500ms via `core:client:streamer-updatePosition`, which drives the server's tier/hysteresis/precache logic above.

See `docs/superpowers/specs/2026-08-12-entity-streamer-design.md` for the full design writeup (tier/budget math, hysteresis margins, data model) and `core/tests/entity_streamer_service_spec.lua` for its test coverage.

## Other services

The manifest also lists `BlipService`, `DeathService`, `MarkerService`, and `PedService`. `BlipService`, `MarkerService`, and `PedService` are empty placeholder files. `DeathService:handlePlayerDeath(player)` runs the `death:handle` hook and heals the player's ped if no hook result handles the death; the framework does not currently call this method from an automatic death event.
