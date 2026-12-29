# Troubleshooting

Start with the FXServer log. The framework prints the failing boot stage, resource load errors, and service-level errors there. Check the Compose service logs when a database or connector issue occurs:

~~~bash
docker compose logs --tail=200 fxserver
docker compose logs --tail=200 mariadb
docker compose logs --tail=200 postgres
~~~

Only the active database profile has a running service. The `fxserver` and database service names match the Compose file.

## `core` or `oblsk_connector` cannot be found

- Ensure the framework repository root, containing `fxmanifest.lua`, is mounted as the FXServer resource named `core`.
- The published infrastructure setup commonly checks the repository out at `./core`. The Compose configuration included with this source tree uses `./framework` and mounts that path to `resources/core`.
- Do not mount the outer source wrapper's `core/` subdirectory as the whole resource; it lacks the root `fxmanifest.lua`.
- Keep `ensure oblsk_connector` before `ensure core` in `server.cfg`.
- Check that the connector repository is mounted at the resource name `oblsk_connector`.
- If `server.cfg` ensures `screencapture` but that resource is absent, install it or comment out its ensure line.

See [Installation](/guide/installation) for both checkout layouts.

## Database does not initialize

Check the active profile, host name, credentials, and driver together:

- MariaDB uses the Compose hostname `mariadb` and `db_driver "mysql"`.
- PostgreSQL uses the Compose hostname `postgres`, `db_driver "postgres"`, and `oblsk_connector`.
- Do not start both profiles for a single server configuration.
- Confirm database passwords are set in `.env` and match `mysql_connection_string` in `server.cfg`.
- Confirm the connector sidecar becomes healthy before the FXServer process starts. In Docker, the entrypoint launches it and injects the process-scoped connector token.
- For a non-Docker setup, configure the connector token for both the Node process and FXServer.

Ordinary database queries have no in-memory fallback. Missing connectors or mismatched configuration should stop database startup.

## Plugin migration did not run

Migration execution requires both pieces:

1. The plugin directory appears in `plugins/registry.json`.
2. Its migration name appears in `server/migrations.json`.

Regenerate registries on the host after adding or removing plugin/module directories:

~~~bash
npm --prefix core run cli -- registry:generate
~~~

Replace `core` with your framework checkout directory if it has another name. The Docker resource mounts are read-only. Check the log for migration errors and the `[Obelisk] READY` marker; bootstrap stops before READY after a failed migration. Lua files load through the root manifest independently of the registry.

## A server or client file never runs

The root `fxmanifest.lua` explicitly lists core scripts and has tier globs for module/plugin scripts. A new directory such as `server/interactions/` will not load until the manifest has a matching tier. Keep registration in a loaded top-level `server/main.lua` or `client/main.lua` when using the current manifest.

For duplicate or missing coverage and load-order errors, run the manifest check from the framework root:

~~~bash
npm run test:manifest
~~~

Do not add a nested plugin `fxmanifest.lua` or start a bundled plugin as a separate resource.

## An action or keybind does nothing

- Check that `ActionService.register` ran from a manifest-loaded server file and that the action id matches exactly.
- Check server logs for action registration or missing action errors.
- For a default key, set `options.default_key` on the server action. Account and character overrides can replace it.
- Client keybinds are refreshed by the built-in KeybindService; the preferences UI is needed only to edit overrides.
- Verify the handler has server-side permission, ownership, and state checks. A client can submit an action id and arbitrary action data directly.

## An interaction is missing or rejected

Check that the server registered the live interaction with numeric coordinates, a range, a label, and an action id. The client requests the current interaction list and uses the closest prompt; the server then checks that the live id still exists, is enabled, and is within range.

For persisted policy checks, register with `InteractionService.registerFromDb(databaseInteractionId, data)`. The policy attaches to that database interaction row id. A temporary id from `InteractionService.register()` has no persisted interaction policy. A direct call to an action does not pass through the InteractionService distance or interaction-policy checks.

## A Vue page is blank or a NUI callback hangs

- Make sure `web/routes.js` default-exports an array with the page path used by `WebView.openFor` or `WebView.openPage`.
- Rebuild the shared UI from the framework's `web/` directory with `npm run build`.
- Use `WebView.on()` for incoming NUI callbacks. It acknowledges each request after the handler returns.
- Use matching event strings across Vue `Obelisk.emit`, client `WebView.on` or `WebView.bridge`, and server `Obelisk.onClient`.
- Check the browser console and FXServer log for route/import and callback errors.
- Do not add a plugin-specific `ui_page`; all module and plugin routes share the core NUI.

## A server event handler receives no Player

The server callback signature is `Obelisk.onClient(name, function(player, ...))`. The wrapper resolves the event source through `PlayerService`. It logs and drops a client event if no Player is registered for that source.

Do not use the implicit global `source` as a long-lived value across asynchronous work. Capture `player:getSource()` when passing a source id to existing APIs, then re-check that the player or owned record is still valid before applying delayed results.

## A database transaction returns `unsupported`

`Database.transaction` requires the selected connector to expose a native `transactionSync` adapter. Check the active resource (`db_connector` explicitly selects one; otherwise the framework checks its built-in order) and confirm the export is available. `mysql-async` has no transaction adapter. Only `oblsk_connector` supports `expectedAffectedRows`; guarded batches on other adapters are rejected before dispatch. The former pooled-query fallback was removed. Do not automatically retry when a transaction call throws or returns an ambiguous outcome; the database may already have committed.

## A scheduled action never fires

- Confirm the action id in `scheduled_jobs` matches a registered `ActionService` action.
- Confirm the row is enabled and its interval or five-field cron expression is valid.
- The poll loop runs every 30 seconds. Cron matching uses the server process local time.
- Scheduler actions receive a system actor. If the handler is meant only for scheduled work, check `actor:isSystem()` so a direct player action request cannot run it.
- Action policies also apply to scheduled actions; any attached policy must accept the system actor or the job will be denied.

For test boundaries and live-server checks, see [Testing](/guide/testing).
