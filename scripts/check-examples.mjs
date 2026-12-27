import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function extractFirstLuaBlock(markdown, heading, file) {
  const headingIndex = markdown.indexOf(heading)
  if (headingIndex < 0) throw new Error(`${file}: missing section ${heading}`)

  const nextHeading = markdown.indexOf('\n## ', headingIndex + heading.length)
  const section = markdown.slice(headingIndex, nextHeading < 0 ? undefined : nextHeading)
  const match = section.match(/(?:```|~~~)lua\s*\n([\s\S]*?)\n(?:```|~~~)/)
  if (!match) throw new Error(`${file}: no Lua example found under ${heading}`)
  return match[1]
}

function runLuaCheck(name, setup, example, assertions) {
  const executable = process.env.LUA_BIN || 'lua5.4'
  console.log(`Running ${name}...`)
  const result = spawnSync(executable, ['-e', `${setup}\n${example}\n${assertions}\n`], {
    encoding: 'utf8',
    timeout: 10_000,
  })

  if (result.error && result.status === null) {
    throw new Error(`Could not run ${executable}: ${result.error.message}`)
  }
  if (result.status !== 0) {
    throw new Error(`${name} failed:\n${result.stderr || result.stdout}`)
  }
  console.log(`✓ ${name}`)
}

const orm = await readFile(path.join(root, 'concepts/orm.md'), 'utf8')
const transferExample = extractFirstLuaBlock(orm, '## Transactions', 'concepts/orm.md')
runLuaCheck(
  'account-transfer transaction example',
  `
local fromId, toId = 11, 22
local queued = {}
Database = {
    transaction = function(callback)
        local tx = {
            add = function(_, query, params, options)
                queued[#queued + 1] = { query = query, params = params, options = options }
            end
        }
        callback(tx)
        return true, 'committed'
    end
}
`,
  transferExample,
  `
assert(ok == true and outcome == 'committed')
assert(#queued == 2)
assert(queued[1].query:find('balance >= ?', 1, true))
assert(queued[1].params[1] == 100 and queued[1].params[2] == fromId and queued[1].params[3] == 100)
assert(queued[1].options.expectedAffectedRows == 1)
assert(queued[2].params[2] == toId and queued[2].options.expectedAffectedRows == 1)
`,
)

const tutorial = await readFile(path.join(root, 'examples/building-a-plugin.md'), 'utf8')
if (!tutorial.includes('plugins/TownHall/server/actions/ExampleAction.lua')
  || !tutorial.includes('Keep one registration for the action ID')) {
  throw new Error('Plugin tutorial must update the generated self-registering action without adding a duplicate registration')
}
if (/replace the generated example registration in `plugins\/TownHall\/server\/main\.lua`/i.test(tutorial)) {
  throw new Error('Plugin tutorial still points to the old inline action registration')
}
const actionExample = extractFirstLuaBlock(tutorial, '## 3. Add an action', 'examples/building-a-plugin.md')
runLuaCheck(
  'Player-based action example',
  `
local registered
local messages = {}
ActionService = {
    register = function(id, handler, options)
        registered = { id = id, handler = handler, options = options }
    end
}
NotificationService = {
    error = function(_, _, message) messages.error = message end,
    success = function(_, _, message) messages.success = message end
}
`,
  actionExample,
  `
assert(registered.id == 'townhall:announce')
registered.handler({}, { mayorName = 'Alex' })
assert(messages.success == 'Alex has been appointed.')
registered.handler({}, nil)
assert(messages.error == 'A mayor name is required.')
`,
)

const policyExample = extractFirstLuaBlock(tutorial, '## 4. Register and attach a policy', 'examples/building-a-plugin.md')
runLuaCheck(
  'Player-based policy example',
  `
local registered
PolicyService = {
    register = function(id, validator, options)
        registered = { id = id, validator = validator, options = options }
    end
}
IsPlayerAceAllowed = function(source, permission)
    return source == 7 and permission == 'command.admin'
end
`,
  policyExample,
  `
assert(registered.id == 'townhall:admin-only')
local admin = { getSource = function() return 7 end }
local player = { getSource = function() return 8 end }
assert(registered.validator(admin, { type = 'action', id = 'townhall:announce' }, {}))
local allowed, reason = registered.validator(player, { type = 'action', id = 'townhall:announce' }, {})
assert(allowed == false and reason == 'Only admins can announce a mayor')
`,
)
