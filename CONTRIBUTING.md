# Contributing

## Validate documentation changes

Use Node.js 24, install the lockfile dependencies, then run the same checks used for pull requests:

```bash
npm ci
npm run check
npm run build
```

`npm run check` verifies required pages and navigation targets, confirms local search is enabled, and executes selected Lua examples with small service mocks. It needs Lua 5.4 (`lua5.4` on `PATH`). VitePress also checks internal links during the build.

## Keep API pages tied to framework source

The API pages are generated from a framework checkout. The method tables are delimited by `<!-- api-methods:start -->` and `<!-- api-methods:end -->`; the generator updates only those blocks.

```bash
node scripts/generate-api.mjs --framework ../framework
node scripts/generate-api.mjs --check --framework ../framework
npm run check:framework -- ../framework
```

Use a full framework commit SHA when checking from GitHub Actions. The `Validate Docs` workflow has a manual run that checks out that exact public framework revision, checks the generated API blocks, and verifies documented CLI scaffold behavior against its source.

### Snapshot for the current handbook update

The new API and scaffold descriptions were reviewed against the local framework working tree at base commit `78592d28cc01213738d211e7a718e6e2fa13bd77` plus pending working-tree changes. At review time, public framework `main` was `649c97695042cd10b23384acf7884bd045c4c697`, 16 commits ahead of that base. Forty tracked files under `core/` and `cli/` differed between the public revision and the local working tree, with three additional untracked core files. The docs pull request therefore uses source-independent checks by default; run the manual framework check against the exact framework revision that contains the corresponding source changes.
