# KeybindService

**Side:** server and client.

Server resolution starts with the action's `default_key`, then applies an account override and finally a character override. Overrides are stored through `PreferenceService` under `keybind:<actionId>`. The server syncs the resolved map to a player; the client requests a sync and checks key names before sending the action ID back.

## Failure behavior

`setOverride` and `clearOverride` raise an error for scopes other than `account` or `character`. `handlePress` logs and ignores an unregistered action ID. The client-side lookup only checks key strings present in its synced map; the server still verifies the action exists before dispatch.

## Method declarations

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `KeybindService.clearOverride` | <code>KeybindService.clearOverride(scope: string, ownerId: number, actionId: string)</code> | — |
| `KeybindService.handlePress` | <code>KeybindService.handlePress(player: Player, actionId: string)</code> | Client pressed a key already known (client-side) to map to this action. |
| `KeybindService.resolve` | <code>KeybindService.resolve(actionId: string, accountId: number&#124;nil, characterId: number&#124;nil) → string&#124;nil</code> | — |
| `KeybindService.resolveAll` | <code>KeybindService.resolveAll(accountId: number&#124;nil, characterId: number&#124;nil) → table</code> | — |
| `KeybindService.setOverride` | <code>KeybindService.setOverride(scope: string, ownerId: number, actionId: string, key: string)</code> | — |
| `KeybindService.syncToClient` | <code>KeybindService.syncToClient(player: Player)</code> | Send this player's fully-resolved keybind map to their client. |

#### Client

| Method | Signature | Source note |
| --- | --- | --- |
| `KeybindService.checkKeyPress` | <code>KeybindService.checkKeyPress(keyName: string)</code> | Check if key is pressed and trigger associated actions |
| `KeybindService.requestSync` | <code>KeybindService.requestSync()</code> | Request keybinds from server |

<!-- api-methods:end -->

## Example

```lua
KeybindService.setOverride('character', characterId, 'vehicle:lock', 'L')
KeybindService.syncToClient(player)

-- On the client, the service handles the key check and server request.
```

## Related methods

- [ActionService](./action.md) defines the action IDs and defaults.
- [PlayerService](./player.md) provides the server player used for sync.
