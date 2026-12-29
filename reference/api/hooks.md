# Hooks

**Side:** server.

Hooks are named callbacks registered in order. `runHook` passes its arguments to each callback, collects results in that order, and calls the final callback after all registered handlers finish. A hook may be synchronous or use the callback style recognized by the service: return a function that receives the result to continue the chain.

## Failure behavior

Hook callbacks run sequentially. A thrown synchronous callback error or async starter error is logged and settles that hook's result as `false`; async callbacks that do not complete within 5,000 ms also settle as `false`. The chain continues after errors and timeouts, and ignores duplicate completions. Errors in the final callback are outside per-hook handling and propagate to its caller.

## Method declarations

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `Hooks.registerHook` | <code>Hooks.registerHook(hookName: string:, callback: function:)</code> | Register a hook callback for a specific hook event. |
| `Hooks.runHook` | <code>Hooks.runHook(hookName: string:, finalCallback: function(results): Called, ...: any:)</code> | Run all registered hook callbacks for a hook event. Collect results in order of registration. Supports synchronous and asynchronous (callback-based) hooks. |

<!-- api-methods:end -->

## Example

```lua
Hooks.registerHook('inventory:beforeTake', function(player, itemId)
    return InventoryPolicy.canTake(player, itemId)
end)

Hooks.runHook('inventory:beforeTake', function(results)
    -- The caller decides how to interpret the collected results.
end, player, itemId)
```

## Related methods

- [ActionService](./action.md) runs `action:before:<id>` and `action:after:<id>` hooks.
- [DeathService](./death.md) runs the `death:handle` hook.
