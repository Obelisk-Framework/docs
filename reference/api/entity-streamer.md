# EntityStreamerService

**Side:** server and client.

The server stores registered entities in 100-unit spatial chunks and sends records as players enter and leave active chunks. Supported record types are `ped`, `marker`, `object`, `pickup`, and `blip`. Group entities use an opaque group key instead of spatial chunk tracking, so callers decide which players should receive them. Client methods spawn and despawn the corresponding local entities from the server messages.

## Failure behavior

Server `register` logs and returns `nil` for an entity type not in its supported registry. Client `spawnEntity` ignores duplicate or pending IDs; unknown types result in no handle and no stored client entity. A despawn cancels any still-pending spawn. Entity model/native failures are not returned as a status from the top-level spawn method.

## Method declarations

The declarations include geometry and selection helpers as well as registration and streaming methods. The server and client tables come from separate source files.

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `EntityStreamerService.broadcastToChunk` | <code>EntityStreamerService.broadcastToChunk(chunkKey: string, eventName: string, data: table)</code> | Broadcast event to all players in a chunk |
| `EntityStreamerService.buildEntityRecord` | <code>EntityStreamerService.buildEntityRecord(entityType: string, entityData: table, entityId: string) → table</code> | Build the flat record `register`/`registerGroupEntity` both produce: `id`/ `type`/`x`/`y`/`z`/`networked` as named fields, every other key of `entityData` (and its nested `data` json blob) shallow-copied onto the same table. |
| `EntityStreamerService.countEntitiesInChunkByType` | <code>EntityStreamerService.countEntitiesInChunkByType(chunkKey: string) → table</code> | Count budget-relevant entities (ped/object/pickup) in a chunk, per type. Markers and blips never consume an entity handle, so they're free. |
| `EntityStreamerService.despawnGroupEntitiesFor` | <code>EntityStreamerService.despawnGroupEntitiesFor(player: Player, groupKey: string)</code> | Despawns every entity currently in `groupKey` for `player` -- the counterpart to sendGroupEntitiesTo, called when a player leaves a group (e.g. |
| `EntityStreamerService.distancePastBoundary` | <code>EntityStreamerService.distancePastBoundary(x: number, y: number, chunkKey: string) → number</code> | How far (x, y) is outside chunkKey's bounds. 0 if still inside. |
| `EntityStreamerService.getChunkBounds` | <code>EntityStreamerService.getChunkBounds(chunkKey: string) → number, number, number, number</code> | Axis-aligned bounds of a chunk. |
| `EntityStreamerService.getChunkEntities` | <code>EntityStreamerService.getChunkEntities(chunkKey: string) → table</code> | Get all entities in a chunk |
| `EntityStreamerService.getChunkEntityRecords` | <code>EntityStreamerService.getChunkEntityRecords(chunkKey: string) → table[]</code> | Resolve a chunk's raw entity-id index into a flat array of full entity records, the same {entityId, entityType, data} shape entityAdd already sends -- so precache payloads and real spawn payloads share one shape. |
| `EntityStreamerService.getChunkKey` | <code>EntityStreamerService.getChunkKey(x: number, y: number) → string</code> | Get chunk key from coordinates |
| `EntityStreamerService.getGroupEntityRecords` | <code>EntityStreamerService.getGroupEntityRecords(groupKey: string) → table[]</code> | — |
| `EntityStreamerService.getOffsetChunk` | <code>EntityStreamerService.getOffsetChunk(chunkKey: string, heading: number) → string</code> | The chunk one step away from chunkKey in the direction `heading` points. FiveM heading convention: 0 = north (+Y), 90 = west (-X), 180 = south (-Y), 270 = east (+X). |
| `EntityStreamerService.getPrecacheChunk` | <code>EntityStreamerService.getPrecacheChunk(currentChunk: string, heading: number) → string, string</code> | The facing chunk (one step from currentChunk toward heading) and the look-ahead chunk (one further step past that, same direction). |
| `EntityStreamerService.getSurroundingChunks` | <code>EntityStreamerService.getSurroundingChunks(chunkKey: string, radius: number) → table</code> | Get surrounding chunk keys |
| `EntityStreamerService.handlePlayerDropped` | <code>EntityStreamerService.handlePlayerDropped()</code> | Clean up player data on disconnect: release their chunk references (and the budget those chunks were holding), drop their chunk tracking, and immediately reassign any networked entities they owned to other observers. |
| `EntityStreamerService.init` | <code>EntityStreamerService.init()</code> | Initialize the streamer: reset in-memory state, then load every currently-enabled entity from the database and register it. |
| `EntityStreamerService.loadChunkForPlayer` | <code>EntityStreamerService.loadChunkForPlayer(player: Player, chunkKey: string)</code> | Load a chunk for a player. |
| `EntityStreamerService.reassignNetworkedEntity` | <code>EntityStreamerService.reassignNetworkedEntity(entityId: string, entityType: string, chunkKey: string, excludedSource: number)</code> | Assign a networked entity whose owner departed to another player currently entitled to observe its chunk. The replacement is told to spawn it right away, rather than waiting for a later chunk transition to recreate it. |
| `EntityStreamerService.register` | <code>EntityStreamerService.register(entityType: string, entityData: table) → string</code> | Register an entity. |
| `EntityStreamerService.registerGroupEntity` | <code>EntityStreamerService.registerGroupEntity(groupKey: string, entityType: string, entityData: table, targetSources: number[]&#124;nil) → string</code> | — |
| `EntityStreamerService.releaseChunkRef` | <code>EntityStreamerService.releaseChunkRef(chunkKey: string)</code> | Drop one player's reference to a chunk, and once nobody references it, give its entities' budget cost back to the global pool. |
| `EntityStreamerService.selectTier` | <code>EntityStreamerService.selectTier(currentChunk: string, facingChunk: string, source: number) → string[], number</code> | Pick the highest tier (widest chunk set) that fits within the global per-type entity budgets. Tier 3 (current chunk only) always succeeds. |
| `EntityStreamerService.selectTierChunksForTier` | <code>EntityStreamerService.selectTierChunksForTier(currentChunk: string, facingChunk: string, tier: number) → string[]</code> | Re-derive the chunk list for an already-committed tier, without re-running budget projection (used only when the committed tier differs from this tick's freshly-selected candidate tier). |
| `EntityStreamerService.sendGroupEntitiesTo` | <code>EntityStreamerService.sendGroupEntitiesTo(player: Player, groupKey: string)</code> | Sends every entity currently in `groupKey` to `player` as entityAdd events -- the "catch this player up" call for whenever they enter a shell that already has furniture in it. |
| `EntityStreamerService.unloadChunkForPlayer` | <code>EntityStreamerService.unloadChunkForPlayer(player: Player, chunkKey: string)</code> | Unload a chunk for a player. When the departing player owned a networked entity, give ownership to another observer immediately before sending the old owner its remove event. |
| `EntityStreamerService.unregister` | <code>EntityStreamerService.unregister(entityType: string, entityId: string)</code> | Unregister an entity |
| `EntityStreamerService.unregisterGroupEntity` | <code>EntityStreamerService.unregisterGroupEntity(groupKey: string, entityType: string, entityId: string, targetSources: number[]&#124;nil)</code> | — |
| `EntityStreamerService.updatePlayerChunks` | <code>EntityStreamerService.updatePlayerChunks(player: Player, x: number, y: number, facingChunk: string)</code> | Update player's active chunks, applying tier selection, boundary hysteresis, and tier hysteresis. |

#### Client

| Method | Signature | Source note |
| --- | --- | --- |
| `EntityStreamerService.despawnEntity` | <code>EntityStreamerService.despawnEntity(entityId: string)</code> | Despawn an entity |
| `EntityStreamerService.init` | <code>EntityStreamerService.init()</code> | Initialize the streamer |
| `EntityStreamerService.spawnBlip` | <code>EntityStreamerService.spawnBlip(data: table) → number</code> | Spawn a blip |
| `EntityStreamerService.spawnEntity` | <code>EntityStreamerService.spawnEntity(entityId: string, entityType: string, entityData: table)</code> | Spawn an entity based on type |
| `EntityStreamerService.spawnMarker` | <code>EntityStreamerService.spawnMarker(data: table) → string</code> | Register marker (drawn each frame, no handle needed) |
| `EntityStreamerService.spawnObject` | <code>EntityStreamerService.spawnObject(data: table, isCurrent: fun(): boolean&#124;nil) → number</code> | Spawn an object |
| `EntityStreamerService.spawnPed` | <code>EntityStreamerService.spawnPed(data: table, isCurrent: fun(): boolean&#124;nil)</code> | — |
| `EntityStreamerService.spawnPickup` | <code>EntityStreamerService.spawnPickup(data: table) → number</code> | Spawn a pickup |

<!-- api-methods:end -->

## Example

```lua
local entityId = EntityStreamerService.register('object', {
    id = objectRow.id,
    x = objectRow.x,
    y = objectRow.y,
    z = objectRow.z,
    heading = objectRow.heading,
    model = objectRow.model,
    networked = false,
    data = { freeze = true },
})

EntityStreamerService.unregister('object', entityId)
```

For non-spatial records, use `registerGroupEntity(groupKey, entityType, data, targetSources)` and send or remove the group's records with `sendGroupEntitiesTo` and `despawnGroupEntitiesFor`.

## Related methods

- [InstanceService](./instance.md) assigns players to routing buckets; group visibility is still managed by the caller.
- [BlipService](./blip.md), [MarkerService](./marker.md), and [PedService](./ped.md) are currently empty server placeholders.
