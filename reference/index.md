# Reference

The reference pages document public framework APIs and their source-level contracts.

> **Development snapshot:** These API pages describe the current sibling `framework/` source and may not match published commit `649c97695042cd10b23384acf7884bd045c4c697`. Current source includes a client `ActionService`, a server `MigrationService`, and revised method contracts across several existing services.

## Core services

### Shared utility namespaces

- [Math, Table, String, and Time](./api/shared-utilities.md) — coordinate, numeric, table, string, and time helpers loaded on both client and server.

### Actions and authorization

- [ActionService](./api/action.md) — register and execute server actions; client-local action handlers.
- [PolicyService](./api/policy.md) — attach and evaluate authorization policies.
- [PermissionService](./api/permission.md) — store polymorphic permission grants.
- [Hooks](./api/hooks.md) — register synchronous or callback-based extension hooks.

### Players and lifecycle

- [PlayerService](./api/player.md) — server-side connected-player registry and `Player` methods.
- [SpawnManagerService](./api/spawn-manager.md) — join and spawn stage transitions.
- [DeathService](./api/death.md) — death hook and default health reset.
- [InjuryService](./api/injury.md) — persistent state, injuries, illnesses, timers, and vitals.
- [InstanceService](./api/instance.md) — stable keys mapped to routing buckets.

### Client interaction and UI

- [InteractionService](./api/interaction.md) — server interaction registration and client prompt handling.
- [InteractionTypeService](./api/interaction-type.md) — plugin-provided interaction metadata for admin UI.
- [KeybindService](./api/keybind.md) — defaults, account and character overrides, and sync.
- [NotificationService](./api/notification.md) — server-to-client and local notifications.
- [ProgressService](./api/progress.md) — server-owned progress lifecycle and client UI bridge.
- [AnimationService](./api/animation.md) — register and play local player animations.
- [WebView](./api/webview.md) — NUI lifecycle, callbacks, and server relay methods.
- [SettingsService](./api/settings.md) — client-side settings response for the NUI.

### Entities, time, and storage

- [EntityStreamerService](./api/entity-streamer.md) — chunk and group entity registration and client streaming.
- [BlipService](./api/blip.md), [MarkerService](./api/marker.md), and [PedService](./api/ped.md) — source files currently declare no callable methods.
- [SchedulerService](./api/scheduler.md) — scheduled action CRUD and polling.
- [CronExpression](./api/cron-expression.md) — five-field cron matching.
- [WeatherService](./api/weather.md) — forecast windows and exposure events.
- [UniqueIdService](./api/unique-id.md) — formatted timestamp-based identifiers.
- [Storage](./api/storage.md) — local or S3 storage and short-lived upload tokens.
- [MigrationService](./api/migration.md) — run and verify a module or plugin migration registry.

### Events

- [Obelisk event wrappers](./api/obelisk-events.md) — same-side, network, secure, and state-bag events.
- [SecureEventService](./api/secure-event.md) — session-bound one-time event names used by secure wrappers.

## Other references

- [ORM](./orm.md) — models, queries, schema, and database access.
- [Existing plugins](./existing-plugins.md) — plugin inventory and links.

## Maintaining this reference

The current API snapshot is generated from the sibling `framework/` source and differs from published commit `649c97695042cd10b23384acf7884bd045c4c697`; known additions include the client `ActionService` and server `MigrationService`, alongside changes to several existing services. From `docs-repo/`, check that generated method tables match the sibling source with:

```sh
node scripts/generate-api.mjs --check --framework ../framework
```

Run the same command without `--check` to update generated tables. The script only replaces marked method-table blocks, preserving page prose and examples.
