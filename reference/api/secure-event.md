# SecureEventService

**Side:** server and client. Prefer the side-checked secure wrappers on [Obelisk](./obelisk-events.md) for normal event use.

This service maintains per-session counters and derives one-time event names for a logical event in each direction. `PlayerService` creates server sessions and delivers the handshake secret after the client requests it. Receivers re-arm the next expected event name as messages arrive.

## Failure behavior

Server sends without an active player session are logged and dropped. Client sends before its handshake completes are logged and dropped. The server also drops a secure event if the actual FXServer sender does not match the player whose handler was armed, or if no `Player` is registered for that sender. Session lifecycle methods are internal framework plumbing.

## Method declarations

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `SecureEventService._armNext` | <code>SecureEventService._armNext(playerId, logicalEvent, callback)</code> | Registers the net event handler for the NEXT expected one-time name for this (playerId, logicalEvent) pair, removing whatever was registered before it. |
| `SecureEventService.emitClientSecure` | <code>SecureEventService.emitClientSecure(logicalEvent, player, ...)</code> | Sends to one client using its current one-time name for this logical event, then advances the counter so the next send gets a fresh name. |
| `SecureEventService.endSession` | <code>SecureEventService.endSession(playerId)</code> | — |
| `SecureEventService.onClientSecure` | <code>SecureEventService.onClientSecure(logicalEvent, callback)</code> | Registers a handler for a client-&gt;server logical event across every current and future session. Server only. |
| `SecureEventService.startSession` | <code>SecureEventService.startSession(playerId, sessionSecret)</code> | — |

#### Client

| Method | Signature | Source note |
| --- | --- | --- |
| `SecureEventService._armNext` | <code>SecureEventService._armNext(logicalEvent, callback)</code> | — |
| `SecureEventService.emitServerSecure` | <code>SecureEventService.emitServerSecure(logicalEvent, ...)</code> | Sends to the server using the current one-time name for this logical event, then advances the counter. |
| `SecureEventService.onServerSecure` | <code>SecureEventService.onServerSecure(logicalEvent, callback)</code> | Registers a handler for a server-&gt;client logical event. Client only. |
| `SecureEventService.startSession` | <code>SecureEventService.startSession(sessionSecret)</code> | — |

<!-- api-methods:end -->

## Example

```lua
-- Server:
Obelisk.onClientSecure('garage:requestState', function(player, garageId)
    Obelisk.emitClientSecure('garage:state', player, { garageId = garageId, open = true })
end)

-- Client:
Obelisk.onServerSecure('garage:state', function(state)
    print(state.garageId, state.open)
end)
Obelisk.emitServerSecure('garage:requestState', garageId)
```

## Related methods

- [Obelisk event wrappers](./obelisk-events.md) expose `onClientSecure`, `emitClientSecure`, `onServerSecure`, and `emitServerSecure`.
- [PlayerService](./player.md) owns server session creation and cleanup.
