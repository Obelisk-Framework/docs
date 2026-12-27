# SettingsService

**Side:** client.

This source file registers a WebView/NUI callback named `core:client:getFormatSettings`. It returns the shared `Settings.format` table directly from the client's loaded copy, without a server round trip. `SettingsService` declares no callable methods of its own.

## Failure behavior

The handler depends on the shared `Settings` table being loaded. The service adds no error handling around returning `Settings.format`.

## Method declarations

<!-- api-methods:start -->

No public methods are declared in the mapped source file.

<!-- api-methods:end -->

## Example

The NUI can request the callback by its registered name, `core:client:getFormatSettings`; the client callback returns the format table. Lua consumers can read the same shared value directly:

```lua
local formatSettings = Settings.format
```

## Related methods

- [WebView](./webview.md) provides the client `WebView.on` callback wrapper.
