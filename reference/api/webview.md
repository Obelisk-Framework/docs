# WebView

**Side:** client and server.

The client owns one persistent NUI instance, focus/cursor state, page messages, and NUI callbacks. The server side exposes generated proxy methods that send the matching operation to one player's client; `WebView.openFor(player, page)` combines page navigation and focus. `WebView.bridge` forwards named fields from an NUI payload as positional arguments to a server event.

## Failure behavior

The server proxy methods require a `Player` argument because they emit a client event to that player. Client `WebView.on` acknowledges the NUI callback with the handler's non-nil result or the string `ok`; handler errors are not caught by this wrapper. `hide` and `destroy` release focus, while `destroy` sends a logical reset and keeps the browser instance alive.

## Method declarations

Server proxy signatures are generated from `WebViewRelayMethods` in `core/shared/WebViewRelay.lua`; their bodies are generated dynamically in the server service. Client declarations come from the client service.

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `WebView.destroy` | <code>WebView.destroy(player, ...)</code> | Server proxy relays to the client WebView.destroy method. |
| `WebView.emitClient` | <code>WebView.emitClient(player, ...)</code> | Server proxy relays to the client WebView.emit method. |
| `WebView.focus` | <code>WebView.focus(player, ...)</code> | Server proxy relays to the client WebView.focus method. |
| `WebView.hide` | <code>WebView.hide(player, ...)</code> | Server proxy relays to the client WebView.hide method. |
| `WebView.hideCursor` | <code>WebView.hideCursor(player, ...)</code> | Server proxy relays to the client WebView.hideCursor method. |
| `WebView.hideGlobalElement` | <code>WebView.hideGlobalElement(player, ...)</code> | Server proxy relays to the client WebView.hideGlobalElement method. |
| `WebView.openFor` | <code>WebView.openFor(player, page)</code> | Opens a page and grants focus for the given player in one call. Replaces the openPage(player, page) + focus(player) pair that every plugin's openForPlayer function repeated. |
| `WebView.openPage` | <code>WebView.openPage(player, ...)</code> | Server proxy relays to the client WebView.openPage method. |
| `WebView.show` | <code>WebView.show(player, ...)</code> | Server proxy relays to the client WebView.show method. |
| `WebView.showCursor` | <code>WebView.showCursor(player, ...)</code> | Server proxy relays to the client WebView.showCursor method. |
| `WebView.showGlobalElement` | <code>WebView.showGlobalElement(player, ...)</code> | Server proxy relays to the client WebView.showGlobalElement method. |
| `WebView.toggleCursor` | <code>WebView.toggleCursor(player, ...)</code> | Server proxy relays to the client WebView.toggleCursor method. |
| `WebView.toggleGlobalElement` | <code>WebView.toggleGlobalElement(player, ...)</code> | Server proxy relays to the client WebView.toggleGlobalElement method. |

#### Client

| Method | Signature | Source note |
| --- | --- | --- |
| `WebView.bridge` | <code>WebView.bridge(nuiEvent, serverEvent, ...)</code> | Bridges a NUI callback straight to an Obelisk server event. |
| `WebView.destroy` | <code>WebView.destroy()</code> | Full logical reset: tells the Vue app to hide every global element and releases focus/cursor. There is one persistent webview for the resource's lifetime; this never tears down the actual browser instance. |
| `WebView.emit` | <code>WebView.emit(eventName, ...)</code> | Generic escape hatch for any plugin-defined NUI message not covered above. |
| `WebView.focus` | <code>WebView.focus()</code> | — |
| `WebView.hide` | <code>WebView.hide()</code> | — |
| `WebView.hideCursor` | <code>WebView.hideCursor()</code> | — |
| `WebView.hideGlobalElement` | <code>WebView.hideGlobalElement(name)</code> | — |
| `WebView.on` | <code>WebView.on(eventName: string, handler: function(data))</code> | Registers an incoming NUI callback without the caller needing to touch RegisterNUICallback directly or remember to call cb('ok') itself: the handler receives just `data`, WebView acks the NUI call right after it returns. |
| `WebView.openFor` | <code>WebView.openFor(page)</code> | Opens a page and grants focus in one call. Client-side parallel of the server's WebView.openFor. |
| `WebView.openPage` | <code>WebView.openPage(page)</code> | — |
| `WebView.show` | <code>WebView.show()</code> | — |
| `WebView.showCursor` | <code>WebView.showCursor()</code> | — |
| `WebView.showGlobalElement` | <code>WebView.showGlobalElement(name)</code> | — |
| `WebView.toggleCursor` | <code>WebView.toggleCursor()</code> | — |
| `WebView.toggleGlobalElement` | <code>WebView.toggleGlobalElement(name)</code> | — |

<!-- api-methods:end -->

## Example

```lua
-- Server: open a page for one player.
WebView.openFor(player, 'garage')

-- Client: map an NUI callback to an Obelisk server event.
WebView.bridge('garage:rename', 'garage:server:rename', 'vehicleId', 'name')
Obelisk.onClient('garage:server:rename', function(player, vehicleId, name)
    print(player:getName(), vehicleId, name)
end)
```

## Related methods

- [Obelisk event wrappers](./obelisk-events.md) provide the network event transport used by the relay.
- [SettingsService](./settings.md) registers a client NUI callback through `WebView.on`.
