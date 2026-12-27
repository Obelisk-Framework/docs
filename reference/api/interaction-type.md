# InteractionTypeService

**Side:** server.

This registry lets plugins declare metadata used by the admin Interactions UI. A descriptor supplies a `typeKey`, label, extra field definitions, presentation requirements, and plugin-owned list/create/update/delete functions. The service stores and returns descriptors; it does not create interactions, render world entities, or call those CRUD functions itself.

## Failure behavior

Registering an existing `typeKey` logs a warning and replaces the descriptor. The service does not validate the descriptor shape. `get` returns `nil` when a key is absent; `listForAdmin` omits the function hooks from its serializable result.

## Method declarations

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `InteractionTypeService.get` | <code>InteractionTypeService.get(typeKey: string) → table&#124;nil</code> | — |
| `InteractionTypeService.listForAdmin` | <code>InteractionTypeService.listForAdmin() → table[]</code> | — |
| `InteractionTypeService.register` | <code>InteractionTypeService.register(descriptor: table)</code> | Register a new interaction type. Registering the same typeKey twice overwrites the previous descriptor (with a warning) -- same convention as ActionService.register for a duplicate actionId. |

<!-- api-methods:end -->

## Example

```lua
local function listRepairBays()
    return {}
end
local function createRepairBay(data)
    return data
end

InteractionTypeService.register({
    typeKey = 'repair_bay',
    label = 'Repair bay',
    fields = { { key = 'organizationId', label = 'Organization', type = 'organization' } },
    blipRequirement = 'optional',
    pedRequirement = 'none',
    markerRequirement = 'optional',
    list = listRepairBays,
    create = createRepairBay,
    update = function(id, data) return true end,
    delete = function(id) return true end,
})
```

## Related methods

- [InteractionService](./interaction.md) owns live spatial interactions.
- [WebView](./webview.md) provides the NUI bridge used by the admin interface.
