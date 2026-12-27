# InjuryService

**Side:** server.

This service persists player state, untreated injuries, and illnesses. Identity resolves to the active character when available, then to the linked account. Vitals and bleed timers are in-memory per server source. State changes invoke registered listeners and emit `oblsk:injury:state_changed`; injury and illness mutations emit their corresponding `oblsk:injury:*` events.

## Failure behavior

Read methods that need an identity return their documented empty/default result when no binding exists (`getState` returns `healthy`; `getBinding` returns `nil`). Mutations that require ownership call an internal binding check and raise an error if neither character nor account identity resolves. Database errors are not caught here.

## Method declarations

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `InjuryService.addIllness` | <code>InjuryService.addIllness(playerId: number, illnessType: string) → number</code> | — |
| `InjuryService.addInjury` | <code>InjuryService.addInjury(playerId: number, zone: string, woundType: string) → number</code> | — |
| `InjuryService.cancelBleedTimer` | <code>InjuryService.cancelBleedTimer(playerId: number)</code> | — |
| `InjuryService.getBinding` | <code>InjuryService.getBinding(playerId: number) → { type: string, id: integer }&#124;nil</code> | Resolve player binding at runtime. |
| `InjuryService.getIllnesses` | <code>InjuryService.getIllnesses(playerId: number) → table[]</code> | — |
| `InjuryService.getInjuries` | <code>InjuryService.getInjuries(playerId: number) → table[]</code> | — |
| `InjuryService.getState` | <code>InjuryService.getState(playerId: number) → string</code> | — |
| `InjuryService.getVitals` | <code>InjuryService.getVitals(playerId: number) → table</code> | — |
| `InjuryService.healAll` | <code>InjuryService.healAll(playerId: number)</code> | Admin heal: clears all injuries, illnesses, sets state to healthy. |
| `InjuryService.onStateChange` | <code>InjuryService.onStateChange(fn: function(playerId, oldState, newState))</code> | — |
| `InjuryService.progressIllness` | <code>InjuryService.progressIllness(playerId: number, illnessId: number, stage: string)</code> | — |
| `InjuryService.setState` | <code>InjuryService.setState(playerId: number, newState: string)</code> | — |
| `InjuryService.setVital` | <code>InjuryService.setVital(playerId: number, key: string, value: any)</code> | — |
| `InjuryService.startBleedTimer` | <code>InjuryService.startBleedTimer(playerId: number, seconds: number)</code> | Start bleed-out countdown. |
| `InjuryService.treatIllness` | <code>InjuryService.treatIllness(playerId: number, illnessId: number)</code> | — |
| `InjuryService.treatInjury` | <code>InjuryService.treatInjury(playerId: number, injuryId: number)</code> | — |

<!-- api-methods:end -->

## Example

```lua
InjuryService.onStateChange(function(playerId, oldState, newState)
    print(('Player %d changed from %s to %s'):format(playerId, oldState, newState))
end)

InjuryService.addInjury(source, 'lower_leg_l', 'blunt')
InjuryService.setState(source, 'injured')
```

## Related methods

- [PlayerService](./player.md) resolves the connected player.
- [WeatherService](./weather.md) emits exposure ticks that gameplay modules can use to update illness state.
