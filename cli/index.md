# CLI Reference

Obelisk ships a code generator CLI (`core/cli/index.js`, built on `commander` and `inquirer`) with `make:*` commands for scaffolding modules, plugins, and the pieces that go inside them.

## Running the CLI

There are two ways to invoke it:

```bash
node cli/index.js make:module MyModule
```

or, after `npm link` (see [`/guide/installation`](/guide/installation)):

```bash
obelisk make:module MyModule
```

Every command resolves its generated paths relative to the current working directory (via `process.cwd()`), so **run these from inside `core/`** — that's where `modules/` and `plugins/` live. Running from anywhere else will create a `modules/` or `plugins/` folder wherever your shell happens to be.

The full command list, in the order `core/cli/index.js` registers them:

| Command | Description |
| --- | --- |
| `make:module [name]` | Create a new module |
| `make:plugin [name]` | Create a new plugin |
| `make:model [name]` | Create a new ORM model |
| `make:migration [name]` | Create a new database migration |
| `make:seeder [name]` | Create a new database seeder |
| `make:action [name]` | Create a new action handler |
| `make:interaction [name]` | Create a new interaction |
| `make:policy [name]` | Create a new policy |
| `registry:generate` | Scan `modules/` and `plugins/` and regenerate their `registry.json` files |

## `make:module`

**Usage:** `obelisk make:module [name]`

If `name` is omitted, you're prompted:

```
Module name:
```
(required — `input.length > 0 || 'Module name is required'`)

The command then always asks:

```
Select features to include:
```
as a checkbox list — `Database Model` (checked), `Database Migration` (checked), `Database Seeder`, `Actions` (checked), `Interactions`, `Keybinds`, `Policies`, `Vue Component`, `Client Services` (checked), `Server Services` (checked).

**What it generates**, under `modules/<ModuleName>/` (the name with only its first letter capitalized, e.g. `myModule` → `MyModule`):

- No `fxmanifest.lua` of its own: module files load inside the `core` resource only when their paths match a tier in the root `fxmanifest.lua`. Run `obelisk registry:generate` afterward so the module is added to `modules/registry.json`, which bootstrap reads to run its migrations.
- `README.md`
- `server/`, `client/`, `shared/` directories (always created)
- if `Database Model` selected: `server/models/<ModuleName>.lua`
- if `Database Migration` selected: `server/migrations/<timestamp>_create_<modulename>s_table.lua`
- if `Database Seeder` selected: `server/seeders/<ModuleName>Seeder.lua`
- if `Server Services` selected: `server/services/<ModuleName>Service.lua`
- if `Client Services` selected: `client/services/<ModuleName>Service.lua`
- if `Actions` selected: `server/actions/Example.lua`

**Example:**

```bash
obelisk make:module Garage
```

```
modules/Garage/
├── README.md
├── server/
│   ├── actions/
│   │   └── Example.lua
│   ├── models/
│   │   └── Garage.lua
│   ├── migrations/
│   │   └── 1723190400000_create_garages_table.lua
│   └── services/
│       └── GarageService.lua
├── client/
│   └── services/
│       └── GarageService.lua
└── shared/
```

The prompt also offers `Interactions`, `Keybinds`, `Policies`, and `Vue Component`, but this generator currently creates no files for those selections. The generated `server/actions/Example.lua` only returns a handler; nothing in the scaffold registers it. Generated server/client service files define `initialize()` functions, but module service initializers are not called automatically. The generated action uses a raw numeric `source`, while runtime action handlers receive a `Player`; adapt it before registration. A generated migration also creates or updates `server/migrations.json`.

## `make:plugin`

**Usage:** `obelisk make:plugin [name]`

If `name` is omitted:

```
Plugin name:
```
(required)

It then always prompts for:

```
Plugin description:
```
(default: `<PluginName> plugin for Obelisk`)

```
Author name:
```
(default: `Your Name`)

```
Select features to include:
```
checkbox — `Database Tables` (checked), `Actions` (checked), `Interactions`, `Keybinds`, `Commands`, `Vue UI Page` (checked), `API Endpoints`.

**What it generates**, under `plugins/<PluginName>/`:

- No `fxmanifest.lua` of its own: plugin files load inside the `core` resource only when their paths match a tier in the root `fxmanifest.lua`. Run `obelisk registry:generate` afterward so the plugin is added to `plugins/registry.json`, which bootstrap reads to run its migrations.
- `shared/config.lua`
- `README.md`
- `server/main.lua` and `client/main.lua` (always created)
- if `Database Tables` selected: `server/migrations/<timestamp>_create_<pluginname>_data_table.lua` (creates a `<pluginname>_data` table)
- if `Actions` selected: `server/actions/ExampleAction.lua`
- if `Commands` selected: `server/commands/ExampleCommand.lua`
- if `Vue UI Page` selected: `web/package.json` (Vite + Vue 3 + Tailwind) and `web/src/components/<PluginName>.vue`

**Example:**

```bash
obelisk make:plugin Garage
```

```
plugins/Garage/
├── README.md
├── shared/
│   └── config.lua
├── server/
│   ├── main.lua
│   ├── migrations/
│   │   └── 1723190400000_create_garage_data_table.lua
│   └── actions/
│       └── ExampleAction.lua
├── client/
│   └── main.lua
└── web/
    ├── package.json
    └── src/
        └── components/
            └── Garage.vue
```

The `Interactions`, `Keybinds`, and `API Endpoints` choices currently create no files. The generated `web/` directory has a package and component but no `routes.js`, so it is not added to the core Vue router until you create that route export and include/build the component in the core NUI setup. `server/actions/ExampleAction.lua` returns a raw-source handler and is not registered by `main.lua`; the inline action in `server/main.lua` is registered, but its generated numeric-source parameter must be changed to `player` to match `ActionService`. Generated service `initialize()` methods are not called by a plugin lifecycle manager. Plugin seeder files are loaded by the manifest but are not run automatically; bootstrap currently runs only the core `DefaultActionsSeeder`.

## `make:model`

**Usage:** `obelisk make:model [name]`

If `name` is omitted:

```
Model name (singular, e.g., User):
```
(required)

Always prompted:

```
Table name (plural):
```
(default: `<modelname>s`)

```
Where should the model be created?
```
list — `Core`, `Module`, `Plugin`. Choosing `Module` or `Plugin` prompts `Select module:` / `Select plugin:` from the existing directories under `modules/` / `plugins/` (and aborts with "No modules found." / "No plugins found." if none exist).

**What it generates:**

- `Core` → `core/server/Models/<ModelName>.lua`
- `Module` → `modules/<module>/server/models/<ModelName>.lua`
- `Plugin` → `plugins/<plugin>/server/models/<ModelName>.lua`

**Example:**

```bash
obelisk make:model Vehicle
# Table name (plural): vehicles
# Where should the model be created? Module
# Select module: Garage
```

```
modules/Garage/server/models/Vehicle.lua
```

## `make:migration`

**Usage:** `obelisk make:migration [name]`

If `name` is omitted:

```
Migration name (e.g., create_users_table):
```
(required)

Always prompted:

```
Where should the migration be created?
```
list — `Core`, `Module`, `Plugin` (same module/plugin selection behavior as `make:model`).

**What it generates:** a file named `<yyyy>_<mm>_<dd>_<HHMMSS>_<name>.lua`, plus an updated `migrations.json` alongside it (the migration name is appended to a `migrations` array):

- `Core` → `core/server/database/migrations/` and `core/server/database/migrations.json`
- `Module` → `modules/<module>/server/migrations/` and `modules/<module>/server/migrations.json`
- `Plugin` → `plugins/<plugin>/server/migrations/` and `plugins/<plugin>/server/migrations.json`

If the migration name matches `create_<table>_table`, the generated content is a ready-made `Schema.create(...)` migration for that table; otherwise it's a generic `Schema.table(...)` stub.

**Example:**

```bash
obelisk make:migration create_garages_table
# Where should the migration be created? Core
```

```
core/server/database/migrations/2026_08_09_143022_create_garages_table.lua
core/server/database/migrations.json   (updated)
```

## `make:seeder`

**Usage:** `obelisk make:seeder [name]`

If `name` is omitted:

```
Seeder name (e.g., UsersSeeder):
```
(required — the CLI appends `Seeder` to the name if it doesn't already end with it)

Always prompted:

```
Where should the seeder be created?
```
list — `Core`, `Module`, `Plugin`.

**What it generates:**

- `Core` → `core/server/database/seeders/<Name>Seeder.lua`
- `Module` → `modules/<module>/server/seeders/<Name>Seeder.lua`
- `Plugin` → `plugins/<plugin>/server/seeders/<Name>Seeder.lua`

**Example:**

```bash
obelisk make:seeder Garages
# Where should the seeder be created? Module
# Select module: Garage
```

```
modules/Garage/server/seeders/GaragesSeeder.lua
```

Seeder files are scaffolds only. Module seeders are outside the module manifest tiers, and bootstrap currently runs only `core/server/database/seeders/DefaultActionsSeeder.lua`; plugin seeders have a manifest tier but are not automatically executed. Add explicit seeder wiring after migrations if you need one to run.

## `make:action`

**Usage:** `obelisk make:action [name]`

If `name` is omitted:

```
Action name (e.g., OpenDoor):
```
(required)

Always prompted:

```
Action ID (snake_case):
```
(default: derived by converting `PascalCase`/`camelCase` to `snake_case`)

```
Where should the action be created?
```
list — `Core`, `Module`, `Plugin`.

**What it generates:**

- `Core` → `core/server/actions/<Name>.lua`
- `Module` → `modules/<module>/server/actions/<Name>.lua`
- `Plugin` → `plugins/<plugin>/server/actions/<Name>.lua`

The current template is a `return function(source, data) ... end` handler with player-existence checks and `NotificationService` calls, and the command prints a reminder to register it with `ActionService.register('<actionId>', require('<path>'))`. Runtime action handlers receive a `Player`, not a numeric source, so adapt the template before registration. For a handler that uses FiveM natives, get the source explicitly:

```lua
return function(player, data)
    local source = player:getSource()
    local playerPed = GetPlayerPed(source)
    NotificationService.success(player, 'OpenDoor', 'Action completed')
end
```

The returned file is not registered merely because it exists under `server/actions/`; add registration in a module or plugin server script that loads it. The `Core` output path, `core/server/actions/<Name>.lua`, also has no current server manifest tier, so add a matching tier or move the file to a loaded path before relying on it. Module and plugin `server/actions/` paths do have manifest tiers.

**Example:**

```bash
obelisk make:action OpenGarageDoor
# Action ID (snake_case): open_garage_door
# Where should the action be created? Module
# Select module: Garage
```

```
modules/Garage/server/actions/OpenGarageDoor.lua
```

## `make:interaction`

**Usage:** `obelisk make:interaction [name]`

If `name` is omitted:

```
Interaction name (e.g., ATM):
```
(required)

Always prompted:

```
Interaction label (shown to player):
```
(default: `Use <name>`)

```
Action ID to trigger:
```
(default: the name lowercased with spaces replaced by underscores)

```
Where should the interaction be created?
```
list — **`Module`, `Plugin` only** (no `Core` option, unlike the other generators).

**What it generates:**

- `Module` → `modules/<module>/server/interactions/<Name>Interaction.lua`
- `Plugin` → `plugins/<plugin>/server/interactions/<Name>Interaction.lua`

The file registers one or more interaction points via `InteractionService.register(...)` inside a `Citizen.CreateThread`, with placeholder `x/y/z` coordinates you're expected to fill in. Current root manifest tiers do not include `modules/*/server/interactions/**/*.lua` or `plugins/*/server/interactions/**/*.lua`, so the generated file is not loaded automatically. Move its registration code into a module/plugin top-level server script or add a matching manifest tier before relying on it. Dynamic interactions do not have a persisted ID for interaction-policy attachments; attach policy to their action.

**Example:**

```bash
obelisk make:interaction Garage
# Interaction label (shown to player): Use Garage
# Action ID to trigger: garage
# Where should the interaction be created? Module
# Select module: Garage
```

```
modules/Garage/server/interactions/GarageInteraction.lua
```

## `make:policy`

**Usage:** `obelisk make:policy [name]`

If `name` is omitted:

```
Policy name (e.g., HasPermission):
```
(required)

Always prompted:

```
Policy ID (camelCase):
```
(default: the name with its first letter lowercased)

```
Policy description:
```
(default: `Checks if <name> requirement is met`)

```
Where should the policy be created?
```
list — `Core`, `Module`, `Plugin`.

**What it generates:**

- `Core` → `core/server/Policies/<Name>Policy.lua`
- `Module` → `modules/<module>/server/policies/<Name>Policy.lua`
- `Plugin` → `plugins/<plugin>/server/policies/<Name>Policy.lua`

The generated file defines a validator and calls `PolicyService.register('<policyId>', validator, { description = '...' })`; the validator template takes a numeric `source`, while runtime validators receive `player, resource, config`. Use `player:getSource()` only for natives that need the numeric ID. Core and plugin policy directories have manifest tiers, but there is no `modules/*/server/policies/**/*.lua` tier, so a generated module policy file is not loaded automatically. `PolicyService.attach` writes to the database: call it after the policy is registered and migrations have created the pivot tables. The command's printed usage example shows an attachment call, but the generator does not create that wiring.

**Example:**

```bash
obelisk make:policy OwnsVehicle
# Policy ID (camelCase): ownsVehicle
# Policy description: Checks if ownsvehicle requirement is met
# Where should the policy be created? Module
# Select module: Garage
```

```
modules/Garage/server/policies/OwnsVehiclePolicy.lua
```

## `registry:generate`

**Usage:** `obelisk registry:generate`

No prompts. Scans `modules/*/` and `plugins/*/` on disk and rewrites `modules/registry.json` and `plugins/registry.json` from what it finds, replacing whatever was there before.

`modules/registry.json` and `plugins/registry.json` aren't committed to the repo. Lua has no way to list a directory's contents at runtime, so `core/server/bootstrap.lua` needs these files to know which modules and plugins to run migrations for; scanning disk on demand is what keeps them accurate without anyone having to hand-maintain a list.

Run this on the host from the framework repository, not inside the Docker container: the infrastructure stack mounts `./core` read-only, so a write from inside the container fails. Run it any time a module or plugin directory is added or removed, and before starting or restarting the server.

**Example:**

```bash
obelisk registry:generate
```

```
modules/registry.json: [oblsk_items, oblsk_vehicles]
plugins/registry.json: [oblsk_banking, oblsk_character-selection, oblsk_garage, oblsk_inventory]
```
