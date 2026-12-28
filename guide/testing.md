# Testing

Run framework and module/plugin checks from the framework repository root, not from the documentation site.

## Commands

The framework package uses Lua 5.4 for its Lua suites and Node.js for the Vue checks.

~~~bash
npm ci
npm test
npm run test:manifest
~~~

`npm test` runs the selected core Lua specs, the manifest/load-guard checks, every module/plugin spec found by `scripts/test-plugins.sh`, and the Node-based tests under `web/`. `npm run test:manifest` runs just `tests/manifest_spec.lua`.

For the full coverage inventory and direct Lua invocation examples, see the [framework tests README](https://github.com/Obelisk-Framework/framework/blob/main/tests/README.md). A spec being present under `tests/` does not guarantee that the current package script runs it; check `package.json` before relying on a particular spec in CI.

## What unit tests cover

The automated suites cover logic that can run outside CitizenFX, using stubs for a small set of FXServer globals. Depending on the suite, this includes:

- Manifest file coverage, duplicate load paths, and top-level global ordering.
- ORM SQL generation, query parameters, schema DDL, model save hooks, and transaction orchestration.
- Obelisk side detection and error behavior, Player registry logic, action/policy logic, and service-level rules.
- Module and plugin Lua specs discovered by the plugin test script.
- Pure Vue helper logic and the NUI endpoint resolver using Node, without a CEF browser.

These tests prove the cases in their assertions. They do not prove that a real FXServer build, connector, NUI page, network event, or gameplay native behaves the same way at runtime.

## Manual FiveM checks

Use a running server for features that depend on CitizenFX. After deploying a build:

1. Check the FXServer log for database initialization, completed migrations, and `[Obelisk] READY`.
2. Join with a player and verify Player registration, account/character linking, and the handshake.
3. Trigger an action or interaction from both its intended path and a forged or stale payload. Confirm the handler reloads and authorizes the current server-side record.
4. Test the NUI open, focus, callback, server response, close, and resource-restart paths in the CEF browser.
5. Exercise database writes and native transactions through the selected connector against a disposable database. Include an `expectedAffectedRows` guard only when testing `oblsk_connector`; other adapters reject guarded batches before dispatch.
6. Verify scheduler jobs with the action id and schedule type that will be used in production.

Core unit tests cannot prove net-event delivery, real proximity checks, key input, NUI focus/rendering, connector I/O, or native transaction behavior. Keep those checks in a live server smoke-test plan; use a test server and disposable data for writes.

## CI and docs builds

The framework's `npm test` script is authoritative for which framework, module, plugin, and web checks run in CI. The docs site has a separate VitePress build. Running a docs build validates page compilation and links, not framework runtime behavior.
