import { access, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const configPath = path.join(root, '.vitepress', 'config.ts')
const config = await readFile(configPath, 'utf8')
const errors = []

const requiredPages = [
  'architecture/index.md',
  'cookbook/index.md',
  'guide/plugin-standards.md',
  'guide/troubleshooting.md',
  'guide/testing.md',
  'guide/deployment.md',
  'reference/index.md',
  'reference/api/action.md',
  'reference/api/animation.md',
  'reference/api/blip.md',
  'reference/api/cron-expression.md',
  'reference/api/death.md',
  'reference/api/entity-streamer.md',
  'reference/api/hooks.md',
  'reference/api/injury.md',
  'reference/api/instance.md',
  'reference/api/interaction.md',
  'reference/api/interaction-type.md',
  'reference/api/keybind.md',
  'reference/api/marker.md',
  'reference/api/migration.md',
  'reference/api/notification.md',
  'reference/api/obelisk-events.md',
  'reference/api/ped.md',
  'reference/api/permission.md',
  'reference/api/player.md',
  'reference/api/policy.md',
  'reference/api/progress.md',
  'reference/api/scheduler.md',
  'reference/api/secure-event.md',
  'reference/api/settings.md',
  'reference/api/shared-utilities.md',
  'reference/api/spawn-manager.md',
  'reference/api/storage.md',
  'reference/api/unique-id.md',
  'reference/api/weather.md',
  'reference/api/webview.md',
]

for (const page of requiredPages) {
  try {
    await access(path.join(root, page))
  } catch {
    errors.push(`Required page is missing: ${page}`)
  }
}

if (!/search\s*:\s*\{\s*provider:\s*['"]local['"]\s*\}/s.test(config)) {
  errors.push('VitePress local search is not enabled in .vitepress/config.ts')
}

const navStart = config.indexOf('    nav: [')
const sidebarStart = config.indexOf('    sidebar:', navStart)
if (navStart < 0 || sidebarStart < 0) {
  errors.push('Could not inspect the VitePress navigation block')
} else {
  const nav = config.slice(navStart, sidebarStart)
  const localLinks = [...nav.matchAll(/link:\s*['"](\/[^'"]*)['"]/g)].map((match) => match[1])
  const topLevelItems = [...nav.matchAll(/^      \{/gm)].length

  if (topLevelItems > 6) {
    errors.push(`Desktop navigation has ${topLevelItems} top-level items; keep it to six or fewer`)
  }

  for (const link of localLinks) {
    const urlPath = decodeURIComponent(link.split(/[?#]/, 1)[0])
    const relativePath = urlPath === '/'
      ? 'index.md'
      : urlPath.endsWith('/')
        ? `${urlPath.slice(1)}index.md`
        : urlPath.endsWith('.html')
          ? `${urlPath.slice(1, -5)}.md`
          : urlPath.endsWith('.md')
            ? urlPath.slice(1)
            : `${urlPath.slice(1)}.md`

    try {
      await access(path.join(root, relativePath))
    } catch {
      errors.push(`Navigation link ${link} has no matching Markdown page (${relativePath})`)
    }
  }
}

if (errors.length) {
  console.error(errors.map((error) => `- ${error}`).join('\n'))
  process.exitCode = 1
} else {
  console.log(`Documentation structure OK (${requiredPages.length} required pages, local search enabled).`)
}
