---
layout: home

hero:
  name: Obelisk Framework
  text: A developer-first FiveM framework
  tagline: Built for the developer writing the plugin, not just the server owner running it. A dual-dialect Lua ORM, a module and plugin system, a Vue 3 NUI, and one CLI that scaffolds all of it to the same conventions core itself follows.
  actions:
    - theme: brand
      text: Get Started
      link: /guide/introduction
    - theme: alt
      text: View on GitHub
      link: https://github.com/Obelisk-Framework/framework

features:
  - title: Dual-dialect ORM
    details: An Eloquent-inspired ORM (models, query builder, migrations) that generates correct SQL for both MySQL/MariaDB and PostgreSQL, switchable via a single convar.
  - title: Modules & Plugins
    details: First-party modules and project plugins load inside core through explicit manifest tiers; migration registries are generated separately.
    link: /architecture/
    linkText: Explore architecture
  - title: CLI generators
    details: 'obelisk make:module, make:plugin, make:model, make:migration, make:action, make:policy, and more — scaffolding that matches the framework''s own conventions.'
  - title: Docker-ready
    details: A separate infrastructure repository provides Docker Compose for FXServer plus MariaDB or PostgreSQL, with scripts for managing the FXServer build.
  - title: API Reference
    details: Browse the documented service and event contracts by API area.
    link: /reference/
    linkText: Open API reference
  - title: Cookbook
    details: Follow practical examples for common framework and plugin tasks.
    link: /cookbook/
    linkText: Browse recipes
---

> **Development snapshot:** Parts of this handbook describe a framework worktree that is ahead of the framework repository's current public `main`. Check the [source snapshot and validation notes](/reference/) before relying on newer API examples.
