# PlayerService

**Side:** server.

The service keeps one `Player` object per connected source. Objects expose the connection source, cached identifier types, player name, notification helper, and client event helper. The registry is populated on `playerJoining`, removed on `playerDropped`, and reconciled against already-connected sources when the resource starts or restarts.

## Failure behavior

`get` returns `nil` when a source is not registered. `getAll` returns an array, empty when no players are connected. `getIdentifier` returns `nil` when FXServer has no value for the requested supported identifier type. The service does not expose its local `Player` constructor as a public global.

## Method declarations

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `Player:emit` | <code>Player:emit(event: string, ...)</code> | — |
| `Player:getIdentifier` | <code>Player:getIdentifier(identifierType: string) → string&#124;nil</code> | — |
| `Player:getName` | <code>Player:getName() → string</code> | — |
| `Player:getSource` | <code>Player:getSource() → number</code> | — |
| `Player:notify` | <code>Player:notify(data: table)</code> | — |
| `PlayerService.get` | <code>PlayerService.get(source: number) → Player&#124;nil</code> | — |
| `PlayerService.getAll` | <code>PlayerService.getAll() → Player[]</code> | Enumerate every currently connected Player. Consumers (weather exposure, progression loops) must use this rather than ad-hoc globals. |
| `PlayerService.reconcileConnectedPlayers` | <code>PlayerService.reconcileConnectedPlayers()</code> | — |

<!-- api-methods:end -->

## Example

```lua
local player = PlayerService.get(source)
if player then
    print(player:getName(), player:getIdentifier('license'))
    player:notify({ type = 'info', title = 'Welcome', description = 'You are connected.' })
end
```

## Related methods

- [NotificationService](./notification.md) implements `Player:notify`.
- [Obelisk event wrappers](./obelisk-events.md) implement `Player:emit` via `emitClient`.
- [SecureEventService](./secure-event.md) starts and ends the player's secure session.
