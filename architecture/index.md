# Architecture

Obelisk runs its framework, first-party modules, and installed plugins inside one FiveM resource named `core`. The root `fxmanifest.lua` is the source of truth for what loads and in what order. The database connector is a separate resource; the Vue NUI is a browser surface hosted by `core`.

The diagrams below use plain text so they render in every VitePress theme.

## Runtime boundaries

~~~text
Infrastructure host / Docker Compose
┌────────────────────────────────────────────────────────────────────┐
│ FXServer                                                           │
│                                                                    │
│  resource: core                                                    │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │ shared Lua scripts                                           │  │
│  │ server Lua VM                         client Lua VM           │  │
│  │ core/ + modules/ + plugins/            core/ + modules/ + plugins/│ │
│  │       │                                      │                │  │
│  │       └─ ORM ── exports.oblsk_connector      │                │  │
│  │                                              │                │  │
│  │                       Obelisk client/server events            │  │
│  │                                              │                │  │
│  │ ui_page: core/html/index.html               │                │  │
│  │                       CEF browser / Vue ◄─ NUI callbacks ─────┘  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                    │
│  resource: oblsk_connector                                         │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │ connector resource + Node.js sidecar ─────────── SQL ─────┐  │  │
│  └────────────────────────────────────────────────────────────┼──┘  │
└───────────────────────────────────────────────────────────────┼─────┘
                                                                ▼
                                                     MariaDB or PostgreSQL

Other independently ensured resources can include screencapture.
A plugin folder under plugins/ is not a separate FiveM resource.
~~~

The framework mount path on the host may vary. Inside FXServer it must appear as resource `core`, whose root contains `fxmanifest.lua`, `core/`, `modules/`, and `plugins/`. Only server Lua calls the connector resource; client Lua talks to the server through events, and the CEF page talks to client Lua through NUI callbacks and messages.

## Boot sequence

~~~text
server.cfg ensures oblsk_connector, then core
       │
       ▼
FXServer reads core/fxmanifest.lua
       ├─ shared scripts: config, event wrappers, load guard, WebView relay
       ├─ server core: ORM → config → models → storage → services
       ├─ core bootstrap chunk starts async database startup
       ├─ module/plugin tiers load in manifest order
       └─ client scripts load for each connected client
               │
               ▼
       Database.init() succeeds
               │
               ├─ core migrations
               ├─ module migrations in modules/registry.json order
               ├─ plugin migrations in plugins/registry.json order
               ├─ queued ActionService registrations are persisted
               ├─ core seeder and core action registration
               ├─ scheduler poll loop starts
               └─ [Obelisk] READY

If database initialization or a migration fails, bootstrap stops before READY.
~~~

Core bootstrap starts database initialization in a thread, so the manifest continues loading module and plugin chunks while boot work proceeds. Plugin code that needs a ready database should wait for `Database.isReady()` before querying it. Migration discovery uses the generated registries; Lua script loading uses the manifest. A registry entry does not load a file, and a manifest entry does not register a migration. See [Modules & Plugins](/concepts/modules-and-plugins) for the current tiers and generator limits.

Application code can use `Obelisk.ready(callback)` to wait for startup on the current side. The callback receives `(true, nil)` after success or `(false, failureReason)` after failure; callbacks registered after startup settles run immediately. `Obelisk.isReady()` reports whether startup succeeded. Callback errors are logged without stopping other readiness callbacks. The bootstrap-only `_markReady()` and `_markFailed(reason)` hooks settle internal state. On the server, `playerConnecting` is deferred until startup finishes; failure rejects the connection with a general message while details stay in server logs. The client settles readiness after bootstrap setup.

## Player lifecycle

~~~text
playerJoining
    │
    ├─ PlayerService creates Player(source, name, identifiers)
    ├─ SecureEventService creates a session
    └─ server holds the handshake secret until the client asks
             │
             ▼
client bootstrap emits obelisk:requestHandshake
             │
             ▼
server emits obelisk:secureHandshake to that source
             │
             └─ client and server can now use secure Obelisk events

Later client event:
Obelisk.onClient(name, callback)
    │ resolves the FiveM source through PlayerService
    ├─ callback(player, ...)
    └─ event is dropped if no Player is registered

playerDropped
    ├─ secure session ends
    └─ Player registry entry is removed
~~~

Use `player:getSource()` when an API needs the numeric FiveM connection id. The server's `Player` also exposes `getName()`, `getIdentifier(type)`, `notify(data)`, and `emit(event, ...)`. Account and active-character state comes from the account/character modules and can be unavailable before those modules link it.

## Action and interaction flow

~~~text
Client keybind                                      Client interaction
     │                                                       │
     ├─ local ActionService handler, if registered            └─ press E
     │   (client-only behavior)                                    │
     └─ otherwise emit core:client:keybinds-pressed               │
              │                                     InteractionService.useClosest()
              │                                                       │
              └─────────────────────┐                 emit core:client:interaction-use
                                    ▼                               │
                       server Obelisk.onClient(...) ◄───────────────┘
                       callback first arg is Player
                                    │
                 ┌──────────────────┴─────────────────┐
                 │                                    │
       KeybindService.handlePress          InteractionService.use
                 │                           checks live id, enabled,
                 │                           distance, DB interaction policy
                 └──────────────────┬─────────────────┘
                                    ▼
                     ActionService.execute(player, actionId, data)
                                    │
                     ├─ PolicyService checks action policies
                     ├─ Hooks runs action:before:<actionId>
                     │      └─ any hook returning false vetoes the action
                     ├─ registered handler runs
                     └─ Hooks runs action:after:<actionId>
~~~

The server also registers `core:client:action-execute`, which accepts an action id and data from a client. A request can carry useful identifiers, but it does not prove that the caller followed the interaction or keybind route. The server owns authorization and gameplay state; handlers must re-read records and verify ownership, state, and distance before changing data. Action policies attach by the string action ID; persisted interaction policies attach by the database row id from `interactions`, not the temporary live registry id.

## NUI message flow

~~~text
Server Lua                         Client Lua                    Vue in CEF
    │                                  │                              │
WebView.openPage(player, '/Shop') ───►│                              │
WebView.focus(player) ────────────────►│                              │
    │                         SendNUIMessage({eventname, args}) ─────►│
    │                                  │                       Obelisk.on(...)
    │                                  │                              │
    │                                  │       Obelisk.emit(name, data)
    │                                  │◄── NUI POST / callback ──────│
    │                                  │ WebView.on(name, handler)    │
    │                                  │                              │
    │                                  │ Obelisk.emitServer(name, ...)
    │◄──────── Obelisk.onClient(name, function(player, ...) ...) ────│
    │                                  │                              │
player:emit(name, payload) ───────────►│ WebView.emit(name, payload) ─►│
~~~

There is one persistent browser page for the resource. A module or plugin adds a Vue route in its `web/routes.js` default export; the core Vite build discovers route files under `modules/*/web/` and `plugins/*/web/`. Use `WebView.on()` for NUI callbacks so the callback is acknowledged, and `WebView.bridge()` for a simple callback-to-server-event relay. See [WebView & NUI](/concepts/webview).

## Event direction and names

| Call | Runs on | Direction | Callback arguments |
| --- | --- | --- | --- |
| `Obelisk.emitServer(name, ...)` | Client | Client to server | — |
| `Obelisk.onClient(name, fn)` | Server | Client to server | `fn(player, ...)` |
| `Obelisk.emitClient(name, player, ...)` | Server | Server to client | — |
| `Obelisk.onServer(name, fn)` | Client | Server to client | `fn(...)` |
| `Obelisk.emit(name, ...)` / `Obelisk.on(name, fn)` | Either side | Local event | Passed arguments |

Obelisk does not add a namespace to event names. Use a stable feature prefix and keep direction or purpose explicit, for example `shop:client:purchase` and `shop:server:sync`, as the shipped shop plugin does. `onClientSecure`, `emitClientSecure`, `onServerSecure`, and `emitServerSecure` wrap client/server messages in session-derived event names. Secure transport does not replace server-side validation.
