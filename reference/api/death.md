# DeathService

**Side:** server.

`DeathService:handlePlayerDeath(player)` runs the `death:handle` hook. If no hook result is truthy, the default handler restores the player's current ped to its maximum health. The source reads the ped coordinates but currently does not use them for respawning.

## Failure behavior

Hook callback errors are handled by [Hooks](./hooks.md). The default path assumes `player` is a valid `Player` object and that its source resolves to a ped; the method does not return a status value.

## Method declarations

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `DeathService:handlePlayerDeath` | <code>DeathService:handlePlayerDeath(player)</code> | — |

<!-- api-methods:end -->

## Example

```lua
DeathService:handlePlayerDeath(player)
```

## Related methods

- [Hooks](./hooks.md) provides the `death:handle` extension point.
- [InjuryService](./injury.md) stores injury and illness state separately.
