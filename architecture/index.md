# Architecture

Obelisk runs its framework, first-party modules, and installed plugins inside one FiveM resource named `core`. The root `fxmanifest.lua` is the source of truth for what loads and in what order. The database connector is a separate resource; the Vue NUI is a browser surface hosted by `core`.

The diagrams show where each part runs and the direction that calls and messages travel.

## Runtime boundaries

<div class="architecture-diagram architecture-runtime" role="group" aria-labelledby="runtime-boundaries">
  <div class="architecture-runtime-layout">
    <section class="architecture-boundary architecture-boundary--host" aria-label="Infrastructure host and server resources">
      <div class="architecture-boundary__title">Infrastructure host / Docker Compose</div>
      <div class="architecture-flow architecture-flow--stack">
        <section class="architecture-boundary architecture-boundary--fxserver">
          <div class="architecture-boundary__title">FXServer</div>
          <div class="architecture-flow architecture-flow--stack">
            <article class="architecture-node">
              <span class="architecture-node__title">Resource <code>core</code></span>
              <span class="architecture-node__detail">Shared Lua scripts and the server Lua VM load the mounted <code>core/</code>, <code>modules/</code>, and <code>plugins/</code> code.</span>
            </article>
            <div class="architecture-edge architecture-edge--down">
              <span class="architecture-edge__label"><code>exports.oblsk_connector</code></span>
              <span class="architecture-edge__line" aria-hidden="true"></span>
            </div>
            <article class="architecture-node">
              <span class="architecture-node__title">Separate resource <code>oblsk_connector</code></span>
              <span class="architecture-node__detail">Connector resource and Node.js sidecar.</span>
            </article>
          </div>
        </section>
        <div class="architecture-edge architecture-edge--down">
          <span class="architecture-edge__label">SQL</span>
          <span class="architecture-edge__line" aria-hidden="true"></span>
        </div>
        <article class="architecture-node architecture-node--database">
          <span class="architecture-node__title">Database</span>
          <span class="architecture-node__detail">MariaDB or PostgreSQL</span>
        </article>
      </div>
    </section>
    <div class="architecture-edge architecture-edge--both architecture-edge--vertical" aria-label="Server and client Lua communicate through Obelisk events">
      <span class="architecture-edge__label">Obelisk client / server events</span>
      <span class="architecture-edge__line" aria-hidden="true"></span>
    </div>
    <section class="architecture-boundary architecture-boundary--client" aria-label="FiveM client and NUI">
      <div class="architecture-boundary__title">FiveM client</div>
      <div class="architecture-flow architecture-flow--stack">
        <article class="architecture-node">
          <span class="architecture-node__title">Client Lua VM</span>
          <span class="architecture-node__detail"><code>core/</code>, <code>modules/</code>, and <code>plugins/</code> client scripts.</span>
        </article>
        <div class="architecture-edge architecture-edge--both architecture-edge--vertical" aria-label="Client Lua and the NUI exchange callbacks and messages">
          <span class="architecture-edge__label">NUI callbacks and messages</span>
          <span class="architecture-edge__line" aria-hidden="true"></span>
        </div>
        <article class="architecture-node">
          <span class="architecture-node__title">CEF browser / Vue</span>
          <span class="architecture-node__detail"><code>ui_page: core/html/index.html</code></span>
        </article>
      </div>
    </section>
  </div>
  <p class="architecture-note">Other independently ensured resources can include <code>screencapture</code>. A plugin folder under <code>plugins/</code> is not a separate FiveM resource.</p>
</div>

The framework mount path on the host may vary. Inside FXServer it must appear as resource `core`, whose root contains `fxmanifest.lua`, `core/`, `modules/`, and `plugins/`. Only server Lua calls the connector resource; client Lua talks to the server through events, and the CEF page talks to client Lua through NUI callbacks and messages.

## Boot sequence

<div class="architecture-diagram" role="group" aria-labelledby="boot-sequence">
  <div class="architecture-flow architecture-flow--three">
    <article class="architecture-node">
      <span class="architecture-node__title"><code>server.cfg</code></span>
      <span class="architecture-node__detail">Ensures <code>oblsk_connector</code>, then <code>core</code>.</span>
    </article>
    <div class="architecture-edge architecture-edge--forward" aria-label="FXServer reads the core manifest">
      <span class="architecture-edge__label">starts</span>
      <span class="architecture-edge__line" aria-hidden="true"></span>
    </div>
    <article class="architecture-node">
      <span class="architecture-node__title"><code>core/fxmanifest.lua</code></span>
      <span class="architecture-node__detail">Loads shared code and core APIs, then the module and plugin scripts, then each side's bootstrap.</span>
    </article>
    <div class="architecture-edge architecture-edge--forward" aria-label="The server bootstrap starts asynchronous startup">
      <span class="architecture-edge__label">server bootstrap</span>
      <span class="architecture-edge__line" aria-hidden="true"></span>
    </div>
    <article class="architecture-node">
      <span class="architecture-node__title">Server startup thread</span>
      <span class="architecture-node__detail"><code>Storage.init()</code> runs, then <code>Database.init()</code> begins.</span>
    </article>
  </div>

  <div class="architecture-lanes">
    <section class="architecture-lane">
      <span class="architecture-lane__title">Server Lua VM</span>
      <div class="architecture-flow architecture-flow--stack">
        <article class="architecture-node"><span class="architecture-node__title">Core ORM, services, config, models</span></article>
        <div class="architecture-edge architecture-edge--down"><span class="architecture-edge__label">then</span><span class="architecture-edge__line" aria-hidden="true"></span></div>
        <article class="architecture-node"><span class="architecture-node__title">Module and plugin server scripts</span><span class="architecture-node__detail">Register services and deferred actions.</span></article>
        <div class="architecture-edge architecture-edge--down"><span class="architecture-edge__label">last</span><span class="architecture-edge__line" aria-hidden="true"></span></div>
        <article class="architecture-node"><span class="architecture-node__title"><code>core/server/bootstrap.lua</code></span></article>
      </div>
    </section>
    <section class="architecture-lane">
      <span class="architecture-lane__title">Each FiveM client</span>
      <div class="architecture-flow architecture-flow--stack">
        <article class="architecture-node"><span class="architecture-node__title">Core client services and actions</span></article>
        <div class="architecture-edge architecture-edge--down"><span class="architecture-edge__label">then</span><span class="architecture-edge__line" aria-hidden="true"></span></div>
        <article class="architecture-node"><span class="architecture-node__title">Module and plugin client scripts</span></article>
        <div class="architecture-edge architecture-edge--down"><span class="architecture-edge__label">last</span><span class="architecture-edge__line" aria-hidden="true"></span></div>
        <article class="architecture-node"><span class="architecture-node__title"><code>core/client/bootstrap.lua</code></span><span class="architecture-node__detail">Settles client readiness after setup.</span></article>
      </div>
    </section>
  </div>

  <section class="architecture-fork" aria-label="Server startup outcomes">
    <div class="architecture-fork__title">Server startup after <code>Database.init()</code></div>
    <div class="architecture-fork__paths">
      <article class="architecture-outcome architecture-outcome--failure">
        <span class="architecture-outcome__label">Database, migration, or lifecycle failure</span>
        <span class="architecture-node__title">Mark startup failed; stop before READY</span>
        <span class="architecture-node__detail"><code>playerConnecting</code> rejects the connection with a general message.</span>
      </article>
      <article class="architecture-outcome">
        <span class="architecture-outcome__label">Database initialized</span>
        <div class="architecture-flow architecture-flow--stack">
          <article class="architecture-node"><span class="architecture-node__title">Validate registries and run the module/plugin <code>register</code> lifecycle</span></article>
          <div class="architecture-edge architecture-edge--down"><span class="architecture-edge__label">migrate in order</span><span class="architecture-edge__line" aria-hidden="true"></span></div>
          <article class="architecture-node"><span class="architecture-node__title">Core migrations → module migrations → ordered plugin migrations</span><span class="architecture-node__detail">Core and module migrations follow package/registry order. Plugin migration entries merge by name, with plugin registry order breaking ties.</span></article>
          <div class="architecture-edge architecture-edge--down"><span class="architecture-edge__label">then</span><span class="architecture-edge__line" aria-hidden="true"></span></div>
          <article class="architecture-node"><span class="architecture-node__title">Persist deferred actions, run seeders, register core actions, initialize entity state</span></article>
          <div class="architecture-edge architecture-edge--down"><span class="architecture-edge__label">database ready</span><span class="architecture-edge__line" aria-hidden="true"></span></div>
          <article class="architecture-node"><span class="architecture-node__title">Run module/plugin <code>boot</code>, start scheduler and weather, run <code>start</code>, then mark Obelisk ready</span></article>
        </div>
      </article>
    </div>
  </section>
</div>

Core bootstrap starts the server startup thread after module and plugin server scripts have loaded. The client bootstrap follows the same manifest rule on each connected client. Plugin code that needs a ready database should wait for `Database.isReady()` before querying it. Migration discovery uses generated registries; Lua script loading uses the manifest. A registry entry does not load a file, and a manifest entry does not register a migration. See [Modules & Plugins](/concepts/modules-and-plugins) for the current tiers and generator limits.

Application code can use `Obelisk.ready(callback)` to wait for startup on the current side. The callback receives `(true, nil)` after success or `(false, failureReason)` after failure; callbacks registered after startup settles run immediately. `Obelisk.isReady()` reports whether startup succeeded. Callback errors are logged without stopping other readiness callbacks. The bootstrap-only `_markReady()` and `_markFailed(reason)` hooks settle internal state. On the server, `playerConnecting` is deferred until startup finishes; failure rejects the connection with a general message while details stay in server logs. The client settles readiness after bootstrap setup.

## Player lifecycle

<div class="architecture-diagram" role="group" aria-labelledby="player-lifecycle">
  <span class="architecture-lane__title">Join and secure handshake</span>
  <div class="architecture-flow architecture-flow--three">
    <article class="architecture-node">
      <span class="architecture-node__title"><code>playerJoining</code></span>
      <span class="architecture-node__detail">Server creates <code>Player(source, name, identifiers)</code> and a secure session, then holds the handshake secret.</span>
    </article>
    <div class="architecture-edge architecture-edge--forward">
      <span class="architecture-edge__label">client requests</span>
      <span class="architecture-edge__line" aria-hidden="true"></span>
    </div>
    <article class="architecture-node">
      <span class="architecture-node__title">Client bootstrap emits <code>obelisk:requestHandshake</code></span>
    </article>
    <div class="architecture-edge architecture-edge--forward">
      <span class="architecture-edge__label">server responds to source</span>
      <span class="architecture-edge__line" aria-hidden="true"></span>
    </div>
    <article class="architecture-node">
      <span class="architecture-node__title">Server emits <code>obelisk:secureHandshake</code></span>
      <span class="architecture-node__detail">Client and server can now use secure Obelisk events.</span>
    </article>
  </div>

  <span class="architecture-lane__title">Later client events</span>
  <div class="architecture-flow architecture-flow--three">
    <article class="architecture-node"><span class="architecture-node__title"><code>Obelisk.onClient(name, callback)</code></span></article>
    <div class="architecture-edge architecture-edge--forward">
      <span class="architecture-edge__label">resolves source through PlayerService</span>
      <span class="architecture-edge__line" aria-hidden="true"></span>
    </div>
    <article class="architecture-node"><span class="architecture-node__title">Callback receives <code>(player, ...)</code></span><span class="architecture-node__detail">If no <code>Player</code> is registered, the event is dropped.</span></article>
  </div>

  <div class="architecture-flow architecture-flow--two architecture-flow--disconnect">
    <article class="architecture-node"><span class="architecture-node__title"><code>playerDropped</code></span></article>
    <div class="architecture-edge architecture-edge--forward"><span class="architecture-edge__label">cleans up</span><span class="architecture-edge__line" aria-hidden="true"></span></div>
    <article class="architecture-node"><span class="architecture-node__title">Secure session ends; Player registry entry is removed</span></article>
  </div>
</div>

Use `player:getSource()` when an API needs the numeric FiveM connection id. The server's `Player` also exposes `getName()`, `getIdentifier(type)`, `notify(data)`, and `emit(event, ...)`. Account and active-character state comes from the account/character modules and can be unavailable before those modules link it.

## Action and interaction flow

<div class="architecture-diagram" role="group" aria-labelledby="action-and-interaction-flow">
  <span class="architecture-lane__title">Client event routes</span>
  <div class="architecture-lanes">
    <section class="architecture-lane">
      <span class="architecture-lane__title">Keybind</span>
      <div class="architecture-flow architecture-flow--stack">
        <article class="architecture-node"><span class="architecture-node__title"><code>KeybindService.checkKeyPress(keyName)</code></span><span class="architecture-node__detail">Uses the key map synced from the server.</span></article>
        <div class="architecture-edge architecture-edge--down"><span class="architecture-edge__label">for each bound action</span><span class="architecture-edge__line" aria-hidden="true"></span></div>
        <article class="architecture-node"><span class="architecture-node__title">Emit <code>core:client:keybinds-pressed</code></span></article>
      </div>
    </section>
    <section class="architecture-lane">
      <span class="architecture-lane__title">Interaction</span>
      <div class="architecture-flow architecture-flow--stack">
        <article class="architecture-node"><span class="architecture-node__title">Press E</span></article>
        <div class="architecture-edge architecture-edge--down"><span class="architecture-edge__label">find nearest interaction</span><span class="architecture-edge__line" aria-hidden="true"></span></div>
        <article class="architecture-node"><span class="architecture-node__title"><code>InteractionService.useClosest()</code></span></article>
        <div class="architecture-edge architecture-edge--down"><span class="architecture-edge__label">emit</span><span class="architecture-edge__line" aria-hidden="true"></span></div>
        <article class="architecture-node"><span class="architecture-node__title"><code>core:client:interaction-use</code></span></article>
      </div>
    </section>
  </div>

  <span class="architecture-lane__title">Server event handlers</span>
  <div class="architecture-lanes">
    <section class="architecture-lane">
      <span class="architecture-lane__title">Keybind</span>
      <div class="architecture-flow architecture-flow--stack">
        <article class="architecture-node"><span class="architecture-node__title"><code>Obelisk.onClient(...)</code></span><span class="architecture-node__detail">Receives <code>Player</code> as the callback's first argument.</span></article>
        <div class="architecture-edge architecture-edge--down"><span class="architecture-edge__label">calls</span><span class="architecture-edge__line" aria-hidden="true"></span></div>
        <article class="architecture-node"><span class="architecture-node__title"><code>KeybindService.handlePress(player, actionId)</code></span><span class="architecture-node__detail">Checks the action id, then calls <code>ActionService.execute()</code>.</span></article>
      </div>
    </section>
    <section class="architecture-lane">
      <span class="architecture-lane__title">Interaction</span>
      <div class="architecture-flow architecture-flow--stack">
        <article class="architecture-node"><span class="architecture-node__title"><code>Obelisk.onClient(...)</code></span><span class="architecture-node__detail">Receives <code>Player</code> as the callback's first argument.</span></article>
        <div class="architecture-edge architecture-edge--down"><span class="architecture-edge__label">calls</span><span class="architecture-edge__line" aria-hidden="true"></span></div>
        <article class="architecture-node"><span class="architecture-node__title"><code>InteractionService.use(player, id)</code></span><span class="architecture-node__detail">Checks the live id, enabled state, distance, and interaction policy. If an action is configured, it calls <code>ActionService.execute()</code>; after success, <code>interaction:use</code> hooks run. Interactions without an action still reach that hook.</span></article>
      </div>
    </section>
  </div>

  <span class="architecture-lane__title">Action execution and outcomes</span>
  <div class="architecture-flow architecture-flow--stack">
    <article class="architecture-node"><span class="architecture-node__title"><code>ActionService.execute(player, actionId, data)</code></span><span class="architecture-node__detail">Returns the final <code>(ok, reason)</code> outcome.</span></article>
    <div class="architecture-edge architecture-edge--down"><span class="architecture-edge__label">checks action policy</span><span class="architecture-edge__line" aria-hidden="true"></span></div>
    <article class="architecture-node"><span class="architecture-node__title">PolicyService</span><span class="architecture-node__detail">Denial returns <code>(false, 'denied')</code>.</span></article>
    <div class="architecture-edge architecture-edge--down"><span class="architecture-edge__label">allowed</span><span class="architecture-edge__line" aria-hidden="true"></span></div>
    <article class="architecture-node"><span class="architecture-node__title"><code>action:before:&lt;id&gt;</code> hooks</span><span class="architecture-node__detail">A false result returns <code>(false, 'veto')</code>.</span></article>
    <div class="architecture-edge architecture-edge--down"><span class="architecture-edge__label">continues</span><span class="architecture-edge__line" aria-hidden="true"></span></div>
    <article class="architecture-node"><span class="architecture-node__title">Registered handler</span><span class="architecture-node__detail">A throw or false return yields <code>(false, 'error')</code>.</span></article>
    <div class="architecture-edge architecture-edge--down"><span class="architecture-edge__label">on success</span><span class="architecture-edge__line" aria-hidden="true"></span></div>
    <article class="architecture-node"><span class="architecture-node__title"><code>action:after:&lt;id&gt;</code> hooks</span><span class="architecture-node__detail">Then returns <code>(true, 'ok')</code>.</span></article>
  </div>
  <p class="architecture-note">An after-hook error or timeout is logged by Hooks and does not undo a handler that already succeeded. The client-to-server action event accepts an action id and data; the server must still verify ownership, state, and distance.</p>
</div>

The server also registers `core:client:action-execute`, which accepts an action id and data from a client. A request can carry useful identifiers, but it does not prove that the caller followed the interaction or keybind route. The server owns authorization and gameplay state; handlers must re-read records and verify ownership, state, and distance before changing data. Action policies attach by the string action ID; persisted interaction policies attach by the database row id from `interactions`, not the temporary live registry id.

## NUI message flow

<div class="architecture-diagram" role="group" aria-labelledby="nui-message-flow">
  <span class="architecture-lane__title">Server → Vue in CEF</span>
  <div class="architecture-flow architecture-flow--three">
    <article class="architecture-node"><span class="architecture-node__title">Server Lua</span><span class="architecture-node__detail"><code>WebView.openPage()</code>, <code>WebView.focus()</code>, or <code>player:emit()</code></span></article>
    <div class="architecture-edge architecture-edge--forward"><span class="architecture-edge__label">server event</span><span class="architecture-edge__line" aria-hidden="true"></span></div>
    <article class="architecture-node"><span class="architecture-node__title">Client Lua</span><span class="architecture-node__detail"><code>WebView.emit()</code></span></article>
    <div class="architecture-edge architecture-edge--forward"><span class="architecture-edge__label"><code>SendNUIMessage</code></span><span class="architecture-edge__line" aria-hidden="true"></span></div>
    <article class="architecture-node"><span class="architecture-node__title">Vue in CEF</span><span class="architecture-node__detail"><code>Obelisk.on(name, callback)</code></span></article>
  </div>

  <span class="architecture-lane__title">Vue in CEF → server</span>
  <div class="architecture-flow architecture-flow--three">
    <article class="architecture-node"><span class="architecture-node__title">Vue calls <code>Obelisk.emit(name, data)</code></span></article>
    <div class="architecture-edge architecture-edge--forward"><span class="architecture-edge__label">NUI POST</span><span class="architecture-edge__line" aria-hidden="true"></span></div>
    <article class="architecture-node"><span class="architecture-node__title">Client Lua</span><span class="architecture-node__detail"><code>WebView.on()</code> or <code>WebView.bridge()</code>, then <code>Obelisk.emitServer()</code></span></article>
    <div class="architecture-edge architecture-edge--forward"><span class="architecture-edge__label">client event</span><span class="architecture-edge__line" aria-hidden="true"></span></div>
    <article class="architecture-node"><span class="architecture-node__title">Server Lua</span><span class="architecture-node__detail"><code>Obelisk.onClient(name, fn(player, ...))</code></span></article>
  </div>
</div>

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

<style scoped>
.architecture-diagram {
  --arch-border: var(--vp-c-divider);
  --arch-card: var(--vp-c-bg);
  --arch-soft: var(--vp-c-bg-soft);
  --arch-text: var(--vp-c-text-1);
  --arch-muted: var(--vp-c-text-2);
  --arch-link: var(--vp-c-brand-1);
  margin: 1.25rem 0 1.75rem;
  padding: clamp(1rem, 2.4vw, 1.5rem);
  border: 1px solid var(--arch-border);
  border-radius: 14px;
  background: var(--arch-soft);
  color: var(--arch-text);
}

.architecture-boundary {
  min-width: 0;
  padding: 1rem;
  border: 1px solid var(--arch-border);
  border-radius: 12px;
  background: var(--arch-card);
}

.architecture-boundary--host {
  background: transparent;
}

.architecture-boundary--fxserver {
  padding: .85rem;
  background: var(--arch-soft);
}

.architecture-boundary__title,
.architecture-lane__title {
  display: block;
  margin: 0 0 .75rem;
  color: var(--arch-muted);
  font-size: .75rem;
  font-weight: 700;
  letter-spacing: .045em;
  line-height: 1.4;
  text-transform: uppercase;
}

.architecture-runtime-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: .45rem;
}

.architecture-flow {
  display: grid;
  align-items: stretch;
  gap: .6rem;
  margin: .75rem 0;
}

.architecture-flow--two {
  grid-template-columns: minmax(0, 1fr) minmax(3.7rem, .45fr) minmax(0, 1fr);
}

.architecture-flow--three {
  grid-template-columns: minmax(0, 1fr) minmax(3.5rem, .4fr) minmax(0, 1fr) minmax(3.5rem, .4fr) minmax(0, 1fr);
}

.architecture-flow--four {
  grid-template-columns: minmax(0, 1fr) minmax(3.25rem, .36fr) minmax(0, 1fr) minmax(3.25rem, .36fr) minmax(0, 1fr) minmax(3.25rem, .36fr) minmax(0, 1fr);
}

.architecture-flow--stack {
  grid-template-columns: minmax(0, 1fr);
  gap: .15rem;
  margin: .45rem 0;
}

.architecture-node,
.architecture-outcome {
  display: flex;
  min-width: 0;
  flex-direction: column;
  justify-content: center;
  gap: .35rem;
  padding: .8rem .9rem;
  border: 1px solid var(--arch-border);
  border-radius: 10px;
  background: var(--arch-card);
  box-shadow: 0 1px 2px rgb(0 0 0 / 4%);
  font-size: .88rem;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.architecture-node__title {
  display: block;
  font-weight: 650;
  line-height: 1.4;
}

.architecture-node__detail {
  display: block;
  color: var(--arch-muted);
  font-size: .82rem;
  line-height: 1.5;
}

.architecture-edge {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: .35rem;
  color: var(--arch-link);
  font-size: .7rem;
  font-weight: 650;
  line-height: 1.35;
  text-align: center;
}

.architecture-edge__label {
  max-width: 9rem;
  overflow-wrap: anywhere;
}

.architecture-edge__line {
  position: relative;
  display: block;
  width: 100%;
  height: 2px;
  background: currentColor;
}

.architecture-edge--forward .architecture-edge__line::after,
.architecture-edge--both .architecture-edge__line::before,
.architecture-edge--both .architecture-edge__line::after {
  position: absolute;
  top: 50%;
  width: .48rem;
  height: .48rem;
  border-top: 2px solid currentColor;
  border-right: 2px solid currentColor;
  content: '';
}

.architecture-edge--forward .architecture-edge__line::after,
.architecture-edge--both .architecture-edge__line::after {
  right: 0;
  transform: translateY(-50%) rotate(45deg);
}

.architecture-edge--both .architecture-edge__line::before {
  left: 0;
  transform: translateY(-50%) rotate(-135deg);
}

.architecture-edge--vertical .architecture-edge__line {
  width: 2px;
  height: 1.25rem;
}

.architecture-edge--vertical.architecture-edge--forward .architecture-edge__line::after {
  top: auto;
  right: auto;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%) rotate(135deg);
}

.architecture-edge--vertical.architecture-edge--both .architecture-edge__line::before {
  top: 0;
  left: 50%;
  transform: translateX(-50%) rotate(-45deg);
}

.architecture-edge--vertical.architecture-edge--both .architecture-edge__line::after {
  top: auto;
  right: auto;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%) rotate(135deg);
}

.architecture-edge--down .architecture-edge__label {
  max-width: 16rem;
}

.architecture-edge--down {
  min-height: 2.35rem;
}

.architecture-edge--down .architecture-edge__line {
  width: 2px;
  height: 1rem;
}

.architecture-edge--down .architecture-edge__line::after {
  position: absolute;
  bottom: 0;
  left: 50%;
  width: .48rem;
  height: .48rem;
  border-top: 2px solid currentColor;
  border-right: 2px solid currentColor;
  content: '';
  transform: translateX(-50%) rotate(135deg);
}

.architecture-lanes,
.architecture-fork__paths {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: .8rem;
  margin-top: 1rem;
}

.architecture-lane {
  min-width: 0;
  padding: .9rem;
  border: 1px solid var(--arch-border);
  border-radius: 12px;
  background: color-mix(in srgb, var(--arch-soft) 72%, var(--arch-card));
}

.architecture-lane > .architecture-flow:first-of-type {
  margin-top: 0;
}

.architecture-fork {
  margin-top: 1.1rem;
  padding: .9rem;
  border: 1px solid var(--arch-border);
  border-radius: 12px;
  background: var(--arch-card);
}

.architecture-fork__title {
  font-weight: 700;
  text-align: center;
}

.architecture-outcome {
  align-items: flex-start;
}

.architecture-outcome--failure {
  align-self: start;
  border-style: dashed;
}

.architecture-outcome__label {
  color: var(--arch-muted);
  font-size: .72rem;
  font-weight: 700;
  letter-spacing: .04em;
  text-transform: uppercase;
}

.architecture-note {
  margin: .8rem 0 0;
  color: var(--arch-muted);
  font-size: .82rem;
  line-height: 1.55;
}

.architecture-edge--wide {
  max-width: 25rem;
  margin: .65rem auto;
}

.architecture-edge--wide .architecture-edge__line {
  height: 1.25rem;
  width: 2px;
}

.architecture-edge--wide .architecture-edge__line::after {
  top: auto;
  bottom: 0;
  left: 50%;
  right: auto;
  transform: translateX(-50%) rotate(135deg);
}

.architecture-flow--disconnect {
  max-width: 47rem;
  margin: 1rem auto 0;
}

@media (max-width: 720px) {
  .architecture-flow--two,
  .architecture-flow--three,
  .architecture-flow--four {
    grid-template-columns: minmax(0, 1fr);
  }

  .architecture-flow--two > .architecture-edge,
  .architecture-flow--three > .architecture-edge,
  .architecture-flow--four > .architecture-edge {
    min-height: 2.35rem;
  }

  .architecture-flow--two > .architecture-edge .architecture-edge__line,
  .architecture-flow--three > .architecture-edge .architecture-edge__line,
  .architecture-flow--four > .architecture-edge .architecture-edge__line {
    width: 2px;
    height: 1rem;
  }

  .architecture-flow--two > .architecture-edge--forward .architecture-edge__line::after,
  .architecture-flow--three > .architecture-edge--forward .architecture-edge__line::after,
  .architecture-flow--four > .architecture-edge--forward .architecture-edge__line::after {
    top: auto;
    right: auto;
    bottom: 0;
    left: 50%;
    transform: translateX(-50%) rotate(135deg);
  }

  .architecture-flow--two > .architecture-edge--both .architecture-edge__line::before,
  .architecture-flow--three > .architecture-edge--both .architecture-edge__line::before,
  .architecture-flow--four > .architecture-edge--both .architecture-edge__line::before {
    top: 0;
    left: 50%;
    transform: translateX(-50%) rotate(-45deg);
  }

  .architecture-flow--two > .architecture-edge--both .architecture-edge__line::after,
  .architecture-flow--three > .architecture-edge--both .architecture-edge__line::after,
  .architecture-flow--four > .architecture-edge--both .architecture-edge__line::after {
    top: auto;
    right: auto;
    bottom: 0;
    left: 50%;
    transform: translateX(-50%) rotate(135deg);
  }

  .architecture-lanes,
  .architecture-fork__paths {
    grid-template-columns: minmax(0, 1fr);
  }

  .architecture-lane {
    padding: .75rem;
  }

  .architecture-fork {
    padding: .75rem;
  }
}
</style>
