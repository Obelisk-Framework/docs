import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const docsRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const frameworkRoot = path.resolve(process.argv[2] || '')
const errors = []

async function source(relativePath) {
  return readFile(path.join(frameworkRoot, relativePath), 'utf8')
}

function requirePattern(label, text, pattern) {
  if (!pattern.test(text)) errors.push(`${label}: expected source contract was not found`)
}

function forbidPattern(label, text, pattern) {
  if (pattern.test(text)) errors.push(`${label}: source contract changed; review the corresponding docs`)
}

if (!process.argv[2]) {
  console.error('Usage: node scripts/check-framework-contracts.mjs <framework-checkout>')
  process.exit(2)
}

const actionService = await source('core/server/Services/ActionService.lua')
const policyService = await source('core/server/Services/PolicyService.lua')
const notifications = await source('core/server/Services/NotificationService.lua')
const actionGenerator = await source('cli/commands/make-action.js')
const policyGenerator = await source('cli/commands/make-policy.js')
const interactionGenerator = await source('cli/commands/make-interaction.js')
const moduleGenerator = await source('cli/commands/make-module.js')
const pluginGenerator = await source('cli/commands/make-plugin.js')
const manifest = await source('fxmanifest.lua')

const servicesDocs = await readFile(path.join(docsRoot, 'concepts/services.md'), 'utf8')
const cliDocs = await readFile(path.join(docsRoot, 'cli/index.md'), 'utf8')
const moduleDocs = await readFile(path.join(docsRoot, 'concepts/modules-and-plugins.md'), 'utf8')
const pluginTutorial = await readFile(path.join(docsRoot, 'examples/building-a-plugin.md'), 'utf8')

requirePattern('Action runtime', actionService, /pcall\(action\.handler,\s*player,\s*data\)/)
requirePattern('Policy runtime', policyService, /pcall\(policy\.validator,\s*player,/)
requirePattern('Notification API', notifications, /function\s+NotificationService\.notify\(player,\s*data\)/)
requirePattern('Action docs', servicesDocs, /function\(player, data\)/)
requirePattern('Policy docs', servicesDocs, /function\(player, resource, config\)/)

requirePattern('Action scaffold registers a Player handler', actionGenerator,
  /ActionService\.register\('\$\{details\.actionId\}', function\(player, data\)/)
requirePattern('Action scaffold preserves an existing file', actionGenerator, /fs\.pathExists\(filePath\)/)
forbidPattern('Action scaffold returns an unregistered raw-source handler', actionGenerator,
  /return function\(source, data\)/)
requirePattern('Action docs describe self-registration', cliDocs,
  /calls `ActionService\.register\(.*when it loads/)
requirePattern('Core generated actions have a manifest tier', manifest,
  /core\/server\/actions\/\*\.lua/)
requirePattern('Module action template registers a Player handler', moduleGenerator,
  /ActionService\.register\('\$\{moduleName\.toLowerCase\(\)\}_example', function\(player, data\)/)
requirePattern('Module action docs describe self-registration', cliDocs,
  /generated `server\/actions\/Example\.lua` registers a Player-based action when the file loads/)
requirePattern('Policy scaffold uses the Player contract', policyGenerator,
  /Validator\(player, resource, config\)/)
forbidPattern('Policy scaffold uses a raw-source validator', policyGenerator,
  /Validator\(source, resource, config\)/)
requirePattern('Policy docs describe the validator arguments', cliDocs,
  /validator receives `player, resource, config`/)
requirePattern('Interaction scaffold path', interactionGenerator, /'server', 'interactions'/)
requirePattern('Interaction path warning', cliDocs, /generated file is not loaded automatically/)
forbidPattern('Module interaction manifest tier', manifest, /modules\/\*\/server\/interactions/)
forbidPattern('Plugin interaction manifest tier', manifest, /plugins\/\*\/server\/interactions/)
requirePattern('Interaction tier note', moduleDocs, /does not have `modules\/\*\/server\/interactions\/` or `plugins\/\*\/server\/interactions\/` tiers/)

requirePattern('Module prompt includes unimplemented choices', moduleGenerator, /value: 'interactions'/)
forbidPattern('Module interaction generator implementation', moduleGenerator, /features\.features\.includes\('interactions'\)/)
requirePattern('Module choice note', cliDocs, /`Interactions`, `Keybinds`, `Policies`, and `Vue Component`.*creates no files/)

requirePattern('Plugin action template registers a Player handler', pluginGenerator,
  /ActionService\.register\('\$\{pluginName\.toLowerCase\(\)\}_example', function\(player, data\)/)
requirePattern('Plugin action docs describe self-registration', cliDocs,
  /`server\/actions\/ExampleAction\.lua` registers its example action when the file loads/)
requirePattern('Plugin tutorial edits the generated action file', pluginTutorial,
  /Replace the generated handler in `plugins\/TownHall\/server\/actions\/ExampleAction\.lua`/)
forbidPattern('Plugin tutorial points to the old inline action location', pluginTutorial,
  /replace the generated example registration in `plugins\/TownHall\/server\/main\.lua`/i)
const pluginMainGenerator = pluginGenerator.slice(pluginGenerator.indexOf('async function generatePluginServer'))
forbidPattern('Plugin main does not duplicate action registration', pluginMainGenerator,
  /ActionService\.register\(/)
requirePattern('Plugin Vue component generation', pluginGenerator, /'src', 'components'/)
forbidPattern('Plugin routes scaffold', pluginGenerator, /routes\.js/)
requirePattern('Plugin routes note', cliDocs, /no `routes\.js`/)

if (errors.length) {
  console.error(errors.map((error) => `- ${error}`).join('\n'))
  process.exitCode = 1
} else {
  console.log('Framework source, CLI scaffolds, and handbook examples match their documented contracts.')
}
