# Quick Start

This walks through the shortest path from a framework clone to a module scaffold and migration run. If you are running the Docker stack, the framework repository is the `core/` directory inside your infrastructure checkout.

## 1. Install dependencies

From the framework repository root:

```bash
npm install
```

## 2. Generate a module

Run the `make:module` generator through the `cli` npm script, passing the module name as an argument:

```bash
npm run cli -- make:module MyFeature
```

This is equivalent to running `node cli/index.js make:module MyFeature` directly — `cli` is just the `"cli": "node cli/index.js"` script defined in `core/package.json`. (If you passed no name, the CLI would prompt for one interactively instead.)

### The feature checklist

Next, `make:module` asks which features to scaffold with an interactive checkbox prompt, `Select features to include:`, offering exactly these choices (checked ones are pre-selected):

- Database Model *(checked)*
- Database Migration *(checked)*
- Database Seeder
- Actions *(checked)*
- Interactions
- Keybinds
- Policies
- Vue Component
- Client Services *(checked)*
- Server Services *(checked)*

Press `space` to toggle a choice and `enter` to confirm. For this walkthrough, accept the defaults.

## 3. What gets generated

Every run creates the module directory itself, `modules/MyFeature/`, along with a `README.md` that lists the features you selected. Beyond that, each selected feature currently adds one generated file:

| Feature | File |
| --- | --- |
| Database Model | `modules/MyFeature/server/models/MyFeature.lua` |
| Database Migration | `modules/MyFeature/server/migrations/<timestamp>_create_myfeatures_table.lua` |
| Database Seeder | `modules/MyFeature/server/seeders/MyFeatureSeeder.lua` |
| Actions | `modules/MyFeature/server/actions/Example.lua` |
| Server Services | `modules/MyFeature/server/services/MyFeatureService.lua` |
| Client Services | `modules/MyFeature/client/services/MyFeatureService.lua` |

With the default selections, running the command above produces:

```
modules/MyFeature/
├── README.md
├── server/
│   ├── models/MyFeature.lua
│   ├── migrations/<timestamp>_create_myfeatures_table.lua
│   ├── actions/Example.lua
│   └── services/MyFeatureService.lua
└── client/
    └── services/MyFeatureService.lua
```

This command creates starter files, not a finished module integration. The generated `server/actions/Example.lua` returns a handler but is not registered by the scaffold. The generated service files define `initialize()` methods, but the framework does not call module service initializers automatically. Edit the files and add any registration or startup wiring your feature needs. The `Interactions`, `Keybinds`, `Policies`, and `Vue Component` checkboxes currently do not generate files.

## 4. Load the module

`MyFeature` loads as part of the `core` resource. Its generated model, service, and action paths match manifest tiers, but the action handler still needs explicit registration. There is nothing to `ensure` separately. `core/server/bootstrap.lua` runs migrations listed in the module's `server/migrations.json` when the module name is in `modules/registry.json`. Run the registry generator from the framework repository on the host; the Docker container mounts `core/` read-only.

Run inside the framework repository (`infrastructure/core` in Docker setups):

```bash
npm run cli -- registry:generate
```

Then, from the infrastructure repository root, restart FXServer with the active database profile:

```bash
docker compose --profile mariadb restart fxserver
```

Use `--profile postgres` instead when running PostgreSQL.

## 5. Verify the module

Confirm the registry generator included the module:

```bash
# Run from the framework repository root (the infrastructure checkout's core/ directory).
rg -n 'MyFeature' modules/registry.json
```

Then check the FXServer log after restarting. On the first boot against a database that has not recorded this migration, expect a line beginning `[Obelisk] Migration completed (MyFeature):` and, after successful startup, `OBELISK FRAMEWORK - READY`. Later restarts skip an already recorded migration, so the completion line may be absent. If the READY banner is missing, inspect the preceding database and migration errors.

## Next steps

- [Modules & Plugins](/concepts/modules-and-plugins) — how modules and plugins fit into the framework architecture.
- [Building a Plugin](/examples/building-a-plugin) — a full worked example that goes further than the default scaffold.
