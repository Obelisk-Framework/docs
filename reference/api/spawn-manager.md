# SpawnManagerService

**Side:** server and client.

The server tracks a player's stage as `connecting` or `spawned` and emits the corresponding event. The client records that stage, freezes or unfreezes the local ped, toggles HUD visibility through a local event, and emits `obelisk:spawnStageChanged` for other client code.

## Failure behavior

There is no returned status or explicit recovery path. Server methods require a valid `Player`; client methods call the FiveM ped and event APIs directly. A player disconnect clears the server stage entry.

## Method declarations

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `SpawnManagerService.getStage` | <code>SpawnManagerService.getStage(player: Player) → string&#124;nil</code> | — |
| `SpawnManagerService.markConnecting` | <code>SpawnManagerService.markConnecting(player: Player)</code> | Called once a connecting player's account has resolved (after oblsk_accounts' playerConnecting handler runs) — signals the client to freeze the player, hide the HUD, and show its own character-selection UI. |
| `SpawnManagerService.readyToSpawn` | <code>SpawnManagerService.readyToSpawn(player: Player, characterId: any)</code> | Called by a character-selection-style plugin once a character has been chosen and its appearance/position applied client-side — signals the client to unfreeze and restore the HUD. |

#### Client

| Method | Signature | Source note |
| --- | --- | --- |
| `SpawnManagerService.FreezePlayer` | <code>SpawnManagerService.FreezePlayer(frozen: boolean)</code> | — |
| `SpawnManagerService.SetHudVisible` | <code>SpawnManagerService.SetHudVisible(visible: boolean)</code> | Fires a local event other HUD-owning plugins can listen for. No listener exists yet in this framework — this defines the contract other plugins can adopt later. |

<!-- api-methods:end -->

## Example

```lua
-- After a character has been selected and applied:
SpawnManagerService.readyToSpawn(player, characterId)

-- Client plugins can observe the stage change:
AddEventHandler('obelisk:spawnStageChanged', function(stage, id)
    print('spawn stage:', stage, id)
end)
```

## Related methods

- [PlayerService](./player.md) calls `markConnecting` when a player joins.
- [DeathService](./death.md) contains the core death hook, but this service does not implement respawn handling.
