# SchedulerService

**Side:** server.

Scheduled jobs invoke actions registered with [ActionService](./action.md). Jobs use either `interval` with `intervalSeconds` or `cron` with `cronExpression`. The bootstrap starts a polling loop that waits for the database, then checks enabled jobs every 30 seconds.

## Failure behavior

`update` and `delete` are no-ops for a missing row. `tick` catches and logs per-row errors. An action outcome that fails records an in-memory retry with exponential backoff starting at 30 seconds and capped at 300 seconds; a later successful run clears it. Invalid schedule configuration is not validated by `create` and may fail later during evaluation.

## Method declarations

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `SchedulerService.create` | <code>SchedulerService.create(actionId: string, scheduleType: string, config: table) → number</code> | — |
| `SchedulerService.delete` | <code>SchedulerService.delete(id: number)</code> | — |
| `SchedulerService.isDue` | <code>SchedulerService.isDue(row: table, now: number) → boolean</code> | — |
| `SchedulerService.list` | <code>SchedulerService.list() → table[]</code> | — |
| `SchedulerService.startTickLoop` | <code>SchedulerService.startTickLoop()</code> | Starts the persistent scheduler poll loop. |
| `SchedulerService.tick` | <code>SchedulerService.tick(now: number)</code> | — |
| `SchedulerService.update` | <code>SchedulerService.update(id: number, attrs: table)</code> | — |

<!-- api-methods:end -->

## Example

```lua
ActionService.register('maintenance:daily', function()
    print('Daily maintenance action ran')
end)

local jobId = SchedulerService.create('maintenance:daily', 'cron', {
    cronExpression = '0 3 * * *',
})

SchedulerService.update(jobId, { enabled = 0 })
```

## Related methods

- [CronExpression](./cron-expression.md) matches cron schedule fields.
- [ActionService](./action.md) supplies the registered action and execution result.
