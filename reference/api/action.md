# ActionService

**Side:** server and client.

The server registry is authoritative. A registered server action may be invoked by interactions, keybinds, UI handlers, or scheduled jobs. Registration queues persistence to the `actions` table; the client service keeps local handlers for client-only work and does not authorize gameplay actions.

## Failure behavior

Server `execute` waits for asynchronous hooks and returns the final `(ok, reason)` result: `false` for a missing action, policy denial, hook veto, or handler error; `true, 'ok'` after a successful handler and after-hook. `executeWithOutcome` returns `false` when the action is missing or denied immediately; otherwise it returns `true` and reports the final outcome through its callback. Client `execute` returns `false` for an unknown action or handler error, and logs handler errors.

## Method declarations

The following declarations are extracted from the current service files. Types appear when present in source annotations.

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `ActionService.execute` | <code>ActionService.execute(player, actionId, data)</code> | Execute an action and return its final outcome, waiting for asynchronous hooks. |
| `ActionService.executeWithOutcome` | <code>ActionService.executeWithOutcome(player: Player, actionId: string, data: table&#124;nil, callback: function&#124;nil)</code> | Execute an action and report its final outcome through callback. The callback may run asynchronously when hook implementations do. |
| `ActionService.exists` | <code>ActionService.exists(actionId: string) → boolean</code> | Check if action exists |
| `ActionService.flushPendingRegistrations` | <code>ActionService.flushPendingRegistrations()</code> | Persists every queued registration into the `actions` table. |
| `ActionService.get` | <code>ActionService.get(actionId: string) → table&#124;nil</code> | Get action by ID |
| `ActionService.getAll` | <code>ActionService.getAll() → table</code> | Get all registered actions |
| `ActionService.getDbId` | <code>ActionService.getDbId(actionId: string) → number&#124;nil</code> | — |
| `ActionService.register` | <code>ActionService.register(actionId: string, handler: function, options: table)</code> | Register a new action |
| `ActionService.resolveDbId` | <code>ActionService.resolveDbId(dbId: number) → string&#124;nil</code> | — |
| `ActionService.unregister` | <code>ActionService.unregister(actionId: string)</code> | Unregister an action |

#### Client

| Method | Signature | Source note |
| --- | --- | --- |
| `ActionService.execute` | <code>ActionService.execute(actionId: string, data: table&#124;nil) → boolean</code> | — |
| `ActionService.register` | <code>ActionService.register(actionId: string, handler: function)</code> | — |

<!-- api-methods:end -->

## Example

```lua
ActionService.register('demo:notice', function(player, data)
    NotificationService.info(player, 'Action ran', data.message or 'The handler completed')
end, { label = 'Show a notice' })

local ok, reason = ActionService.execute(player, 'demo:notice', { message = 'Hello' })
```

## Related methods

- [PolicyService](./policy.md) controls server action authorization.
- [Hooks](./hooks.md) provides `action:before:<id>` and `action:after:<id>` extension points.
- [KeybindService](./keybind.md) dispatches registered action IDs from key presses.
- [SchedulerService](./scheduler.md) runs registered actions on a schedule.
