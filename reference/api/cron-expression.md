# CronExpression

**Side:** server.

`CronExpression.matches` checks a five-field expression (`minute hour day month weekday`) against a Unix timestamp. Fields support `*`, a single number, comma-separated values, ranges, and `/step` forms. Matching uses the server process's local wall clock through `os.date`; the service has no timezone parameter.

## Failure behavior

An input that does not contain exactly five whitespace-separated fields raises a Lua error. Field bounds and step syntax are interpreted by the parser; callers should provide valid cron fields.

## Method declarations

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `CronExpression.matches` | <code>CronExpression.matches(expression: string, timestamp: number) → boolean</code> | — |

<!-- api-methods:end -->

## Example

```lua
if CronExpression.matches('*/15 9-17 * * 1-5', os.time()) then
    print('A quarter-hour boundary during the weekday work window')
end
```

## Related methods

- [SchedulerService](./scheduler.md) uses cron expressions for scheduled jobs.
