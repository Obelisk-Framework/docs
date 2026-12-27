# Building a Plugin

This walkthrough uses the current plugin scaffold to add an action and a policy. It focuses on the runtime contracts and the wiring the scaffold leaves to you. See the [CLI reference](/cli/index) for the complete generated file list.

Run the commands from the framework repository root (`core/` in the standard infrastructure checkout). If you installed the CLI globally with `npm link`, use `obelisk`; otherwise use `node cli/index.js`.

## 1. Generate the plugin scaffold

```bash
npm run cli -- make:plugin TownHall
```

Keep `Database Tables` and `Actions` selected. The generated layout includes:

```text
plugins/TownHall/
├── README.md
├── shared/config.lua
└── server/
    ├── main.lua
    ├── migrations.json
    ├── migrations/<timestamp>_create_townhall_data_table.lua
    └── actions/ExampleAction.lua
```

The generated migration creates a `townhall_data` table with an ID, JSON `data`, and timestamps. The plugin action file returns a handler, but `server/main.lua` does not require or register that file. The inline example action in `server/main.lua` is registered. Both generated action examples use a numeric `source`; update them to the runtime `Player` argument before using them. The migration is listed in `server/migrations.json` for bootstrap to run.

The generator also offers `Interactions`, `Keybinds`, and `API Endpoints`, but currently creates no files for those choices. The Vue choice creates a package and component, but no `routes.js`, and plugin service `initialize()` functions are not called by a lifecycle manager. Treat the generated code as a scaffold to review and wire.

## 2. Add a model (optional)

To use the generated `townhall_data` table through the ORM, create a model for that table:

```bash
npm run cli -- make:model TownHall
```

Enter `townhall_data` for the table name and choose `Plugin` → `TownHall`. In the generated `plugins/TownHall/server/models/TownHall.lua`, keep the table name and configure the JSON column:

```lua
TownHall.table = 'townhall_data'
TownHall.fillable = { 'data' }
TownHall.casts = { data = 'json' }
```

The scaffold includes starter `name` and `description` fields; replace those with the fields in the generated migration. The migration is already registered in `server/migrations.json`; do not add a second create-table migration for the same table.

## 3. Add an action

Action handlers receive `function(player, data)`. `player` is the framework `Player` wrapper; use `player:getSource()` only when a FiveM native needs the numeric source. Replace the generated example registration in `plugins/TownHall/server/main.lua` with an action that uses the current contract:

```lua
ActionService.register('townhall:announce', function(player, data)
    if type(data) ~= 'table' or type(data.mayorName) ~= 'string' or data.mayorName == '' then
        NotificationService.error(player, 'Town Hall', 'A mayor name is required.')
        return
    end
    local mayorName = data.mayorName
    NotificationService.success(player, 'Town Hall', mayorName .. ' has been appointed.')
end, { label = 'Announce mayor' })
```

The action can then be invoked by another server service with `ActionService.execute(player, 'townhall:announce', { mayorName = 'Alex' })`. Actions can also be called by keybinds or interactions. Callers should validate IDs and other data they supply.

## 4. Register and attach a policy

The plugin manifest includes a tier for `plugins/*/server/policies/**/*.lua`, so a policy file in this directory is loaded. A validator receives the `Player`, resource metadata, and attachment config:

```lua
-- plugins/TownHall/server/policies/AdminOnlyPolicy.lua
PolicyService.register('townhall:admin-only', function(player, resource, config)
    local source = player:getSource()
    if not IsPlayerAceAllowed(source, 'command.admin') then
        return false, 'Only admins can announce a mayor'
    end
    return true
end, { description = 'Restricts the mayor announcement to admins' })
```

Attach it to the action with:

```lua
PolicyService.attach('action', 'townhall:announce', 'townhall:admin-only', {})
```

`PolicyService.attach` writes to the database. Put the attachment in a server-console-only command in `plugins/TownHall/server/main.lua` so it runs after migrations:

```lua
RegisterCommand('townhall:attach_admin_policy', function(source)
    if source ~= 0 then
        print('[TownHall] Run townhall:attach_admin_policy from the server console.')
        return
    end

    if PolicyService.attach('action', 'townhall:announce', 'townhall:admin-only', {}) then
        print('[TownHall] Admin policy attached to townhall:announce')
    end
end, false)
```

After the framework prints `OBELISK FRAMEWORK - READY`, run this exact command in the FXServer console:

```text
townhall:attach_admin_policy
```

Putting the attachment call at file-load time can race database migrations. `ActionService.execute` checks attached policies before the action handler and denies the action if a policy rejects, errors, or is unavailable.

## 5. Register the plugin and start it

From the framework repository root, regenerate the module and plugin registries:

```bash
npm run cli -- registry:generate
```

Restart FXServer from the infrastructure repository:

```bash
docker compose --profile mariadb restart fxserver
```

Use `--profile postgres` when the server uses PostgreSQL. The plugin code loads as part of the `core` resource; do not add `ensure TownHall`. Bootstrap runs core migrations, then registered module migrations, then registered plugin migrations. On the first boot that applies this table migration, look for `[Obelisk] Migration completed (TownHall): ...` and, after startup succeeds, `OBELISK FRAMEWORK - READY`. Subsequent restarts skip the recorded migration, so its completion line may not appear again.

## What's next

Read [Modules & Plugins](/concepts/modules-and-plugins) for manifest tiers and migration registries, and [Services](/concepts/services) for the action, policy, interaction, and Player APIs.
