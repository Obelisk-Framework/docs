# ProgressService

**Side:** server and client.

The server owns active progress records, completion deadlines, cancellation policy, and callbacks. `start` accepts a numeric player source and sends the UI payload to that player's client. The client displays the progress UI and reports completion or cancellation requests; the server remains authoritative.

## Failure behavior

`start` returns `(nil, reason)` for a non-numeric source, invalid duration, missing player, or failed client notification. Durations default to 5000 ms and must be between zero and 24 hours. Client completion is rejected until the server timer has elapsed; client cancellation is rejected when `canCancel` is false. Trusted server `cancel` intentionally bypasses that flag. Completion and cancellation callbacks are protected by `pcall` and failures are logged.

## Method declarations

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `ProgressService.cancel` | <code>ProgressService.cancel(player, progressId)</code> | Trusted server cancellation. This intentionally bypasses canCancel. |
| `ProgressService.cancelAll` | <code>ProgressService.cancelAll(target)</code> | — |
| `ProgressService.complete` | <code>ProgressService.complete(player, progressId)</code> | Trusted server completion. Client requests use requestComplete instead. |
| `ProgressService.getActive` | <code>ProgressService.getActive(target)</code> | — |
| `ProgressService.requestCancel` | <code>ProgressService.requestCancel(player, progressId)</code> | Client cancellation respects the server-owned canCancel flag. |
| `ProgressService.requestComplete` | <code>ProgressService.requestComplete(player, progressId)</code> | Client completion is accepted only once the server monotonic deadline has elapsed. |
| `ProgressService.start` | <code>ProgressService.start(target, data, onComplete, onCancel) → string&#124;nil, string&#124;nil</code> | Start a progress bar for a numeric player source. The public networking boundary remains Player-only; sources are resolved before state is stored. |

<!-- api-methods:end -->

## Example

```lua
local progressId, reason = ProgressService.start(source, {
    label = 'Repairing vehicle',
    duration = 8000,
    canCancel = true,
}, function(player)
    NotificationService.success(player, 'Repair complete', 'The vehicle is ready')
end, function(player)
    print('Repair cancelled for player', player:getSource())
end)

if not progressId then print(reason) end
```

## Related methods

- [PlayerService](./player.md) resolves source IDs and player sessions.
- [WebView](./webview.md) hosts the client UI that displays progress.
