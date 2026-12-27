# NotificationService

**Side:** server and client.

The server helpers send a notification payload to a `Player`; the client service displays it through NUI and also supports local notifications. Payload fields are `type`, `title`, `description`, optional millisecond `duration`, and optional custom `color`. Server-side convenience types are `success`, `error`, `warning`, and `info`.

## Failure behavior

The server fills in defaults and changes an unknown type to `default` when no custom color is provided. A server call requires a valid `Player` because it emits through `player:emit`; this method does not catch send or hook errors. Client `show` assumes a notification table and appends an ID before forwarding it to NUI.

## Method declarations

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `NotificationService.error` | <code>NotificationService.error(player: Player, title: string, description: string, duration: number)</code> | Send error notification |
| `NotificationService.info` | <code>NotificationService.info(player: Player, title: string, description: string, duration: number)</code> | Send info notification |
| `NotificationService.notify` | <code>NotificationService.notify(player: Player, data: table)</code> | Send notification to a player |
| `NotificationService.success` | <code>NotificationService.success(player: Player, title: string, description: string, duration: number)</code> | Send success notification |
| `NotificationService.warning` | <code>NotificationService.warning(player: Player, title: string, description: string, duration: number)</code> | Send warning notification |

#### Client

| Method | Signature | Source note |
| --- | --- | --- |
| `NotificationService.error` | <code>NotificationService.error(title, description, duration)</code> | — |
| `NotificationService.info` | <code>NotificationService.info(title, description, duration)</code> | — |
| `NotificationService.notify` | <code>NotificationService.notify(data: table)</code> | Client-side notification (doesn't go through server) |
| `NotificationService.show` | <code>NotificationService.show(notification: table)</code> | Show a notification |
| `NotificationService.success` | <code>NotificationService.success(title, description, duration)</code> | Convenience methods |
| `NotificationService.warning` | <code>NotificationService.warning(title, description, duration)</code> | — |

<!-- api-methods:end -->

## Example

```lua
NotificationService.success(player, 'Vehicle secured', 'The doors are locked', 4000)
```

```lua
-- Client-only local notification:
NotificationService.info('Saved', 'Your settings were updated')
```

## Related methods

- [PlayerService](./player.md) provides the server `Player` argument.
- [Hooks](./hooks.md) can observe the server `notification:sent` event.
- [WebView](./webview.md) is the NUI layer that receives client messages.
