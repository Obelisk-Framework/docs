# InstanceService

**Side:** server.

Maps a stable string key to a persistent `instance_buckets` row and a FiveM routing bucket ID. The service uses the row ID plus an offset of `1000`; the same key resolves to the same bucket. It tracks current membership in memory so callers can list members and `leave` can return a player to bucket `0`.

## Failure behavior

Database/model failures are not caught. `enter` and `leave` expect a valid `Player` object; membership queries reflect the service's in-memory tracking. Bucket population is disabled and entity lockdown is set to `strict` when a player enters.

## Method declarations

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `InstanceService.enter` | <code>InstanceService.enter(player: Player, key: string) → number</code> | Moves `player` into `key`'s bucket, disabling ambient population/traffic in it the first time this process resolves that key. Records membership so getPlayersIn/leave/playerDropped cleanup can find this player again. |
| `InstanceService.getCurrentBucket` | <code>InstanceService.getCurrentBucket(player: Player) → number</code> | — |
| `InstanceService.getCurrentKey` | <code>InstanceService.getCurrentKey(player: Player) → string&#124;nil</code> | — |
| `InstanceService.getOrCreateBucket` | <code>InstanceService.getOrCreateBucket(key: string) → number</code> | — |
| `InstanceService.getPlayersIn` | <code>InstanceService.getPlayersIn(key: string) → number[]</code> | — |
| `InstanceService.leave` | <code>InstanceService.leave(player: Player)</code> | Moves `player` back to the default overworld bucket (0) and clears their membership from whatever key they were previously in, if any. |
| `InstanceService.resetForTests` | <code>InstanceService.resetForTests()</code> | Test-only: resets module state between spec cases. |

<!-- api-methods:end -->

## Example

```lua
local bucketId = InstanceService.enter(player, 'shellbuilder:shell:42')
local sources = InstanceService.getPlayersIn('shellbuilder:shell:42')

InstanceService.leave(player) -- returns the player to routing bucket 0
```

## Related methods

- [PlayerService](./player.md) supplies `Player` objects and cleans up on disconnect.
