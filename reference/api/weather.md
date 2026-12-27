# WeatherService

**Side:** server.

Forecasts are stored as time windows in `WeatherForecast` rows. `boot` clears and regenerates a forecast when the stored horizon is under one day; `tick` syncs a changed current window to all clients, trims stale rows, and extends the horizon. A separate exposure loop emits cold or heat exposure events when configured thresholds are crossed.

## Failure behavior

Database/model errors are not caught in forecast methods. `getCurrentWindow` returns `nil` when no stored row covers the timestamp; `tick` then returns without emitting a sync. Weather types and thresholds depend on `WeatherConfig`.

## Method declarations

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `WeatherService.boot` | <code>WeatherService.boot(now: number)</code> | Called on server boot. Clears stale forecast and regenerates if needed. |
| `WeatherService.emitExposure` | <code>WeatherService.emitExposure(window: table, tickMinutes: number)</code> | Emit exposure events for all connected players based on current window. |
| `WeatherService.generateForecast` | <code>WeatherService.generateForecast(now: number, startType: string&#124;nil)</code> | Generate full 14-day forecast starting at `now`, writing to DB. Each 2-hour window is inserted as its own row. |
| `WeatherService.getCurrentWindow` | <code>WeatherService.getCurrentWindow(now: number) → table&#124;nil</code> | — |
| `WeatherService.getForecast` | <code>WeatherService.getForecast() → table[]</code> | — |
| `WeatherService.getTemperature` | <code>WeatherService.getTemperature(month: number, now: number) → number</code> | — |
| `WeatherService.getWeatherType` | <code>WeatherService.getWeatherType(month: number, prevType: string, rng: function()) → string</code> | — |
| `WeatherService.startExposureTick` | <code>WeatherService.startExposureTick()</code> | Start the exposure tick loop (every tick_interval seconds). |
| `WeatherService.startTick` | <code>WeatherService.startTick()</code> | Start the tick loop. Called once from bootstrap. |
| `WeatherService.tick` | <code>WeatherService.tick(now: number)</code> | Advance window if expired; sync to all clients. |

<!-- api-methods:end -->

## Example

```lua
local current = WeatherService.getCurrentWindow(os.time())
if current then
    print(current.weather_type, current.temperature)
end
```

## Related methods

- [InjuryService](./injury.md) can consume exposure events in gameplay code.
- [SchedulerService](./scheduler.md) is a general scheduled action runner; weather has its own tick loops.
