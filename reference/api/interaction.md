# InteractionService

**Side:** server and client.

The server registers world interactions and broadcasts add, update, and remove messages. A registration contains coordinates, optional range and label, an action ID, and options. The client tracks the broadcast registry, updates nearby prompts, and sends the closest interaction ID to the server when used. The server checks existence, enabled state, range, and any attached policy before executing the action.

## Failure behavior

Unknown or disabled interaction IDs are logged and ignored by server `use`; out-of-range use is rejected. Mutators silently return when the live ID or DB-backed registration is absent. `registerFromDb` tracks a DB row against one or more live IDs so `*ById` methods can fan changes out to those registrations.

## Method declarations

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `InteractionService.get` | <code>InteractionService.get(interactionId: number) → table&#124;nil</code> | Get interaction by ID |
| `InteractionService.getAll` | <code>InteractionService.getAll() → table</code> | Get all interactions |
| `InteractionService.getNearby` | <code>InteractionService.getNearby(x: number, y: number, z: number, range: number) → table</code> | Get interactions within range of coordinates |
| `InteractionService.register` | <code>InteractionService.register(data: table) → number</code> | Register a new interaction |
| `InteractionService.registerFromDb` | <code>InteractionService.registerFromDb(dbId: number, data: table) → number</code> | Like register(), but also records which persisted `interactions` row this live registration came from, so it can later be found and mutated/removed by that DB id via updateByDbId/setEnabledByDbId/unregisterById. |
| `InteractionService.setEnabled` | <code>InteractionService.setEnabled(interactionId: number, enabled: boolean)</code> | Enable/disable interaction |
| `InteractionService.setEnabledByDbId` | <code>InteractionService.setEnabledByDbId(dbId: number, enabled: boolean)</code> | Same fan-out as updateByDbId, for enabled/disabled. |
| `InteractionService.unregister` | <code>InteractionService.unregister(interactionId: number)</code> | Unregister an interaction |
| `InteractionService.unregisterById` | <code>InteractionService.unregisterById(dbId: number)</code> | Unregisters every live registration tied to dbId (see registerFromDb). Safe to call even if some/all of those live ids were already individually unregistered (e.g. via unregister()) -- no double-free, no crash. |
| `InteractionService.update` | <code>InteractionService.update(interactionId: number, data: table)</code> | Update interaction data |
| `InteractionService.updateByDbId` | <code>InteractionService.updateByDbId(dbId: number, data: table)</code> | Applies `data` (a shallow field patch, same shape as update()'s) to every live registration tied to dbId. |
| `InteractionService.use` | <code>InteractionService.use(player: Player, interactionId: number)</code> | Handle interaction use (triggered from client) |

#### Client

| Method | Signature | Source note |
| --- | --- | --- |
| `InteractionService.draw3DText` | <code>InteractionService.draw3DText(x, y, z, text)</code> | Draw 3D text for interaction |
| `InteractionService.updateNearby` | <code>InteractionService.updateNearby()</code> | Update nearby interactions based on player position |
| `InteractionService.useClosest` | <code>InteractionService.useClosest()</code> | Use the closest interaction |

<!-- api-methods:end -->

## Example

```lua
local interactionId = InteractionService.register({
    x = coords.x, y = coords.y, z = coords.z,
    range = 2.0,
    label = 'Open shop',
    action = 'shop:open',
})

InteractionService.setEnabled(interactionId, false)
```

## Related methods

- [ActionService](./action.md) executes the interaction's action ID.
- [PolicyService](./policy.md) checks policies attached to interactions.
- [InteractionTypeService](./interaction-type.md) describes plugin-owned types for the admin UI.
