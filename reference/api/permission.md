# PermissionService

**Side:** server.

The service stores grants as `(owner_type, owner_id, permission_key)` rows. A module registers each owner type before grant and revoke operations; delegates can make an owner inherit a permission from related entity references. The `has` method checks only a direct grant, while `can` also checks delegates.

## Failure behavior

`grant` and `revoke` raise an error when `ownerType` has not been registered. `revokeAll` and direct `has` do not require registration. Delegate resolver errors are not caught by `can` and propagate to the caller.

## Method declarations

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `PermissionService.addDelegate` | <code>PermissionService.addDelegate(typeName: string, resolverFn: function(ownerId))</code> | Registers a resolver that extends what "can &lt;typeName&gt; #id do X" means, on behalf of a DIFFERENT module than the one owning typeName. |
| `PermissionService.can` | <code>PermissionService.can(ownerType: string, ownerId: number, key: string) → boolean</code> | — |
| `PermissionService.grant` | <code>PermissionService.grant(ownerType: string, ownerId: number, key: string)</code> | — |
| `PermissionService.has` | <code>PermissionService.has(ownerType: string, ownerId: number, key: string) → boolean</code> | Direct grant lookup only. No unregistered-type check: a lookup for an owner type nobody ever registered is simply always false, same as one that was registered but never granted anything. |
| `PermissionService.list` | <code>PermissionService.list(ownerType: string, ownerId: number) → string[]</code> | — |
| `PermissionService.registerType` | <code>PermissionService.registerType(typeName: string, Model: table)</code> | — |
| `PermissionService.revoke` | <code>PermissionService.revoke(ownerType: string, ownerId: number, key: string)</code> | — |
| `PermissionService.revokeAll` | <code>PermissionService.revokeAll(ownerType: string, ownerId: number)</code> | Deletes every grant for this owner, regardless of key. |

<!-- api-methods:end -->

## Example

```lua
PermissionService.registerType('department', Department)
PermissionService.grant('department', departmentId, 'garage.manage')

if PermissionService.can('department', departmentId, 'garage.manage') then
    print('Permission granted directly or through a delegate')
end
```

## Related methods

- [PolicyService](./policy.md) evaluates action and interaction authorization policies.
- [ORM reference](../orm.md) covers the models used for persistence.
