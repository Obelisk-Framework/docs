# Obelisk event wrappers

**Side:** shared local events, with client-only and server-only network methods.

`Obelisk` wraps FiveM event primitives and always uses the full event name supplied by the caller; it does not add a namespace. `emit` and `on` are same-side local events. `emitClient` is server-only and accepts a `Player` or the `-1` broadcast sentinel. `emitServer` is client-only. Server `onClient` callbacks receive the resolved `Player` as their first argument; client `onServer` callbacks receive the event arguments as sent.

## Failure behavior

Calling a method from the wrong runtime side raises a Lua error. `emitClient` also raises unless its recipient is a `Player` object with `getSource` or `-1`. `onClient` drops and logs a message when no `Player` is registered for the sender. Secure sends without an active session are dropped by `SecureEventService`. `onStateBag` delegates to `AddStateBagChangeHandler`; its callback receives `(bagName, key, value, bagId, replicated)`.

## Method declarations

The shared file defines side-specific implementations and wrong-side error stubs. The generated table keeps those entries separated by runtime side.

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `Obelisk.emitClient` | <code>Obelisk.emitClient(eventName: string, player: Player&#124;number, ...)</code> | Send an event to one client. Server only. |
| `Obelisk.emitClientSecure` | <code>Obelisk.emitClientSecure(eventName: string, player: Player, ...)</code> | — |
| `Obelisk.emitServer` | <code>Obelisk.emitServer()</code> | — |
| `Obelisk.emitServerSecure` | <code>Obelisk.emitServerSecure()</code> | — |
| `Obelisk.onClient` | <code>Obelisk.onClient(eventName: string, callback: function(player, ...))</code> | Register a handler for an event a client sent via Obelisk.emitServer. |
| `Obelisk.onClientSecure` | <code>Obelisk.onClientSecure(eventName: string, callback: function(player, ...))</code> | Secure variant of onClient: the underlying net event name is a one-time HMAC-derived name that changes on every send (see SecureEventService). |
| `Obelisk.onServer` | <code>Obelisk.onServer()</code> | — |
| `Obelisk.onServerSecure` | <code>Obelisk.onServerSecure()</code> | — |

#### Client

| Method | Signature | Source note |
| --- | --- | --- |
| `Obelisk.emitClient` | <code>Obelisk.emitClient()</code> | — |
| `Obelisk.emitClientSecure` | <code>Obelisk.emitClientSecure()</code> | — |
| `Obelisk.emitServer` | <code>Obelisk.emitServer(eventName: string, ...)</code> | Send an event to the server. Client only. |
| `Obelisk.emitServerSecure` | <code>Obelisk.emitServerSecure(eventName: string, ...)</code> | — |
| `Obelisk.onClient` | <code>Obelisk.onClient()</code> | — |
| `Obelisk.onClientSecure` | <code>Obelisk.onClientSecure()</code> | — |
| `Obelisk.onServer` | <code>Obelisk.onServer(eventName: string, callback: function)</code> | Register a handler for an event the server sent via Obelisk.emitClient. Client only. |
| `Obelisk.onServerSecure` | <code>Obelisk.onServerSecure(eventName: string, callback: function)</code> | — |

#### Shared

| Method | Signature | Source note |
| --- | --- | --- |
| `Obelisk.emit` | <code>Obelisk.emit(eventName: string, ...)</code> | Trigger a local, same-side event (no networking). |
| `Obelisk.on` | <code>Obelisk.on(eventName: string, callback: function)</code> | Register a handler for a local, same-side event (or a global engine event like playerJoining/playerConnecting/onResourceStop). |
| `Obelisk.onStateBag` | <code>Obelisk.onStateBag(keyName: string, bagFilter: string, callback: function)</code> | Register a handler for state bag key changes. bagFilter narrows to a bag-name prefix (e.g. 'entity:', 'player:') or '' for all bags. callback receives (bagName, key, value, bagId, replicated). |

<!-- api-methods:end -->

## Example

```lua
-- Server:
Obelisk.onClient('garage:lock', function(player, vehicleId)
    print('lock request from', player:getName(), vehicleId)
end)
Obelisk.emitClient('garage:locked', player, vehicleId)

-- Client:
Obelisk.emitServer('garage:lock', vehicleId)
Obelisk.onServer('garage:locked', function(vehicleId)
    print('vehicle locked:', vehicleId)
end)
```

## Related methods

- [SecureEventService](./secure-event.md) implements one-time event names used by the secure wrappers.
- [PlayerService](./player.md) supplies the `Player` object passed to server event handlers.
- [WebView](./webview.md) uses these wrappers for server-to-client UI relay.
