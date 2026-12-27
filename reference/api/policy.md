# PolicyService

**Side:** server.

Policies are named validator functions attached to action or interaction records. Each validator receives `(player, resource, config)` and returns an allow value plus an optional reason. Attachments are stored in the matching action or interaction policy table; an unattached resource passes `check`.

## Failure behavior

An unknown policy ID makes `attach` return `false`. A resource type other than `action` or `interaction` raises an error in attachment lookup and checking methods. A missing registered validator or a validator error denies the check with a reason; a false validator result denies with its reason or the default access-denied text.

## Method declarations

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `PolicyService.attach` | <code>PolicyService.attach(resourceType: string, resourceId: any, policyId: string, config: table)</code> | Attach a policy to a resource (stores in database) |
| `PolicyService.check` | <code>PolicyService.check(player: Player, resourceType: string, resourceId: any) → boolean, string</code> | Check if player passes all policies for a resource |
| `PolicyService.detach` | <code>PolicyService.detach(resourceType: string, resourceId: any, policyId: string)</code> | Detach a policy from a resource (removes from database) |
| `PolicyService.getPolicies` | <code>PolicyService.getPolicies(resourceType: string, resourceId: any) → table</code> | Get all policies attached to a resource (from database) |
| `PolicyService.register` | <code>PolicyService.register(policyId: string, validator: function, options: table)</code> | Register a policy validator |

<!-- api-methods:end -->

## Example

```lua
PolicyService.register('garage:owner', function(player, resource, config)
    return player:getIdentifier('license') == config.ownerLicense, 'Only the owner can use this garage'
end)

PolicyService.attach('action', 'garage:open', 'garage:owner', { ownerLicense = license })
```

## Related methods

- [ActionService](./action.md) and [InteractionService](./interaction.md) call `PolicyService.check` during use.
- [PermissionService](./permission.md) stores reusable grants that a validator can consult.
