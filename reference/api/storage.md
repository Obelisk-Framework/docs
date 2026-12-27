# Storage

**Side:** server.

`Storage.init` selects the `local` or `s3` adapter from the `storage_driver` convar. The service exposes file put, delete, and URL lookup operations. It can also mint short-lived single-use tokens for the `/storage/upload` HTTP handler; a token binds an upload to the server-selected key and content type.

## Failure behavior

`init` returns `false` and prints a fatal configuration message for an unknown driver or incomplete S3 configuration. `put`, `delete`, and `url` raise an error until initialization succeeds. Token minting raises when 256 pending tokens already exist. Tokens expire after 60 seconds; `consumeUploadToken` removes the token on lookup, including expired entries.

## Method declarations

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `Storage.consumeUploadToken` | <code>Storage.consumeUploadToken(token: string) → table&#124;nil</code> | Consumes a token if valid (exists, not expired). Single-use: removes it either way once looked up, so a second call for the same token always misses. Returns nil if the token was never valid. |
| `Storage.delete` | <code>Storage.delete(key: string) → boolean</code> | — |
| `Storage.init` | <code>Storage.init() → boolean</code> | — |
| `Storage.mintUploadToken` | <code>Storage.mintUploadToken(key: string, contentType: string) → string</code> | Registers a pending upload and returns a short-lived, single-use token for it. |
| `Storage.peekUploadToken` | <code>Storage.peekUploadToken(token: string) → table&#124;nil</code> | Peeks at a pending upload without consuming it, for pre-validation in the HTTP handler (size/signature checks) before the single-use consume. |
| `Storage.put` | <code>Storage.put(key: string, bytes: string, contentType: string) → string</code> | — |
| `Storage.url` | <code>Storage.url(key: string) → string</code> | — |

<!-- api-methods:end -->

## Example

```lua
if not Storage.init() then return end

local imageUrl = Storage.put('avatars/player-42.jpg', imageBytes, 'image/jpeg')
local token = Storage.mintUploadToken('captures/player-42.jpg', 'image/jpeg')
```

## Related methods

- [WebView](./webview.md) provides NUI callbacks; upload handling itself is a server HTTP handler.
- [ORM reference](../orm.md) documents the separate database persistence service.
