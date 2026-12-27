# MigrationService

**Side:** server.

`runAt(basePath, label)` reads `migrations.json` below the supplied resource-relative base path, executes each migration not already recorded in the ledger, and records it only after the migration succeeds. The path is concatenated with `migrations.json` and `migrations/<name>.lua`, so callers pass a base path ending in `/`.

## Failure behavior

A missing registry is treated as an empty migration set and returns success. Malformed registries, invalid names, missing migration files, compile or execution failures, query errors, failed `up` functions, and unverified ledger inserts return `false` with an error string. Failures stop the current run.

## Method declarations

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `MigrationService.runAt` | <code>MigrationService.runAt(basePath: string, label: string) → boolean, string&#124;nil</code> | Run every pending migration listed at basePath .. |

<!-- api-methods:end -->

## Example

```lua
local ok, err = MigrationService.runAt('modules/vehicles/server/database/', 'Vehicles')
if not ok then
    print(err)
end
```

## Related methods

- [ORM reference](../orm.md) describes the database layer used by migrations.
