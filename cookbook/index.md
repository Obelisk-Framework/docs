# Cookbook

These recipes use the APIs in the framework source snapshot documented here. They assume the plugin code is installed under the bundled `plugins/` tree and loaded by the root manifest. See [Plugin standards](/guide/plugin-standards) before adding files.

## Read the shipped ATM action

The shipped `oblsk_banking` implementation in `plugins/oblsk_banking/server/main.lua` registers one ATM action using an action ID plus interaction options. This excerpt shows its current call shape; do not paste it into that plugin a second time. A new plugin should use its own action id and register it once from a manifest-loaded server file.

~~~lua
-- plugins/oblsk_banking/server/main.lua
local function openBankingUI(player, page, atmId)
    local characterId = CharacterService.getActiveCharacterId(player:getSource())
    if not characterId then return end

    local account = BankingService.getPersonalAccount(characterId)
    if not account then
        NotificationService.error(player, 'No account', 'Visit a bank branch to open an account')
        return
    end

    local atm = atmId and ATMMachine:find(atmId) or nil
    WebView.openPage(player, page)
    WebView.focus(player)
    player:emit('banking:server:sync', {
        account = account,
        transactions = BankingService.listTransactions(account.id),
        cards = BankingService.listCards(account.id),
        atm = atm and {
            id = atm.id,
            name = atm.name,
            cash_amount = atm.cash_amount,
            max_cash = atm.max_cash,
        } or nil,
    })
end

ActionService.register('banking:atm-use', function(player, data)
    local interaction = data and data.interaction
    local atmId = interaction and interaction.options and interaction.options.atmId
    if not atmId then return end

    local locked, reason = BankingService.tryLockAtm(player:getSource(), atmId)
    if not locked then
        NotificationService.error(player, 'ATM in use', reason)
        return
    end

    openBankingUI(player, '/BankingAtm', atmId)
end, { label = 'Use ATM' })
~~~

When a plugin creates the live interaction from a stored ATM and interaction row, use `InteractionService.registerFromDb(interaction.id, data)` and put `atmId` in `options`. The normal interaction path checks the server registry, enabled state, distance, and persisted interaction policy before calling the action. That does not prove the action's `data.interaction` came from that path: `ActionService` also accepts direct action-execute requests with client-supplied data. For sensitive operations, reload the ATM and its interaction row from the database in the action handler, then verify authoritative player distance, applicable policy, and account ownership. The shipped `tryLockAtm` helper only checks that the ATM exists and is not locked by another source; it does not check distance. The complete shipped plugin releases the lock on close and disconnect.

## Handle a shop purchase

The shop browser sends only a shop id, stock row ids, quantities, payment method, and optional card id. The server reloads current stock and prices before charging; do not accept a client-computed total. The current `ShopService.purchase` does not enforce proximity to the shop, so add an authoritative location/session check if purchases must be limited to in-person use.

~~~lua
-- plugins/oblsk_shop/client/main.lua
WebView.on('shop:checkout', function(data)
    WebView.emitServer(
        'shop:client:purchase',
        data.shopId,
        data.lines,
        data.method,
        data.cardId
    )
end)
~~~

~~~lua
-- plugins/oblsk_shop/server/main.lua
Obelisk.onClient('shop:client:purchase', function(player, shopId, lines, method, cardId)
    local ok, reason = ShopService.purchase(
        player:getSource(),
        shopId,
        lines,
        method,
        cardId
    )

    if not ok then
        NotificationService.error(player, 'Purchase failed', reason)
        player:emit('shop:server:purchaseResult', { ok = false, reason = reason })
        return
    end

    player:emit('shop:server:sync', buildSync(player, shopId))
    player:emit('shop:server:purchaseResult', { ok = true })
end)
~~~

In Vue, the matching callback is `Obelisk.emit('shop:checkout', { shopId, lines, method, cardId })`. The client relays server messages with `Obelisk.onServer('shop:server:sync', ...)` and `WebView.emit('shop:sync', payload)`. That split is how the existing shop page works.

## Add a server action with a default key

Register the action on the server. The keybind service uses `options.default_key` as the base key and allows account and character overrides through preferences.

~~~lua
ActionService.register('garage:open', function(player)
    player:emit('garage:client:open')
end, {
    label = 'Open garage',
    default_key = 'F6',
})
~~~

~~~lua
-- plugins/my_garage/client/main.lua
Obelisk.onServer('garage:client:open', function()
    WebView.openFor('/Garage')
end)
~~~

Use a registered action id consistently in keybind overrides and scheduler rows. A key is only an input shortcut; policy checks and server-side ownership checks still decide whether the action can do work.

## Restrict an action and check domain permissions

For an action-level gate, attach the shipped ACE policy after the database is ready. The action policy key is the action string, not the numeric row in `actions`. `attach` updates an existing pivot, so this setup is safe to run on each boot.

~~~lua
-- plugins/my_feature/server/main.lua
ActionService.register('my_feature:manage', function(player, data)
    -- Perform the server-side operation.
end, { label = 'Manage feature' })

Citizen.CreateThread(function()
    while not Database.isReady() do
        Citizen.Wait(200)
    end

    PolicyService.attach('action', 'my_feature:manage', 'isAdmin', {})
end)
~~~

`isAdmin` checks `IsPlayerAceAllowed(player:getSource(), 'admin')`. A persisted interaction policy instead attaches to the database interaction row id: `PolicyService.attach('interaction', interactionRowId, 'isAdmin', {})`. A purely dynamic interaction has no persisted id for policy lookup.

For feature-specific grants, register the owning model once after its model file has loaded. Call `grant` and `can` from a handler or service after database startup. A grant does not automatically gate actions; check it in your server handler or policy validator.

~~~lua
-- Replace Garage with the BaseModel subclass owned by this feature.
PermissionService.registerType('garage', Garage)

PermissionService.grant('garage', garageId, 'garage.manage')
if PermissionService.can('garage', garageId, 'garage.manage') then
    -- The garage has this grant directly or through a registered delegate.
end
~~~

Models using the `HasPermissions` trait get instance methods `:grant(key)`, `:revoke(key)`, `:can(key)`, and `:permissionList()`. Use `PermissionService.has` for a direct grant lookup; `can` also checks delegates.

## Add a vehicle interaction at a garage point

`InteractionService` registers fixed coordinates. This example puts a prompt at a configured garage point and verifies the vehicle record belongs to the player's active character before replying. It does not trust a vehicle id sent by the client.

~~~lua
ActionService.register('garage:inspect-vehicle', function(player, data)
    -- Resolve the live entry from the server registry. Do not trust the
    -- client-supplied data.interaction table on a direct action call.
    local liveId = data and tonumber(data.interactionId)
    local live = liveId and InteractionService.get(liveId) or nil
    if not live or not live.enabled or live.action ~= 'garage:inspect-vehicle' then return end

    local ped = GetPlayerPed(player:getSource())
    local coords = GetEntityCoords(ped)
    local distance = #(vector3(coords.x, coords.y, coords.z) - vector3(live.x, live.y, live.z))
    if distance > (live.range or 2.0) + 1.0 then return end

    if live.dbInteractionId then
        local allowed = PolicyService.check(player, 'interaction', live.dbInteractionId)
        if not allowed then return end
    end

    local vehicleId = tonumber(live.options and live.options.vehicleId)
    local characterId = CharacterService.getActiveCharacterId(player:getSource())
    local vehicle = vehicleId and Vehicle:find(vehicleId) or nil
    if not vehicle
        or vehicle.owner_type ~= 'character'
        or vehicle.owner_id ~= characterId
    then
        NotificationService.error(player, 'Garage', 'That vehicle is not yours')
        return
    end

    player:emit('garage:server:vehicle', {
        id = vehicle.id,
        plate = vehicle.plate,
        displayName = vehicle.display_name,
        netId = VehicleService.activeNetIds[vehicle.id],
    })
end, { label = 'Inspect vehicle' })

InteractionService.register({
    x = 215.0,
    y = -810.0,
    z = 30.7,
    range = 2.0,
    label = 'Inspect vehicle',
    action = 'garage:inspect-vehicle',
    options = { vehicleId = 42 }, -- configured server-side vehicle row
})
~~~

For a moving vehicle target, get its network id from the client only as a hint, then resolve it on the server with `VehicleService.findVehicleIdByNetId(netId)` and check ownership and distance before acting. The example above uses a static, server-registered garage interaction so it can resolve an authoritative vehicle id from the server registry. `VehicleService.spawn(vehicleId, { x, y, z, heading })` creates a saved vehicle and returns its network id; it does not implement garage access rules.

## Add a Vue route and bridge it to Lua

A route file must default-export an array. The root Vite build eagerly discovers these files under plugin and module `web/` directories.

~~~js
// plugins/my_feature/web/routes.js
export default [
  {
    path: '/MyFeature',
    name: 'MyFeature',
    component: () => import('./MyFeature.vue'),
  },
]
~~~

Use the shared bridge module from a plugin Vue component. This is the actual relative import used by the shipped shop plugin.

~~~vue
<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import Obelisk from '../../../web/src/obelisk.js'

const state = ref(null)
const onSync = (payload) => { state.value = payload }

onMounted(() => {
  Obelisk.on('my_feature:server:sync', onSync)
  Obelisk.emit('my_feature:client:requestSync', {})
})

onBeforeUnmount(() => {
  Obelisk.off('my_feature:server:sync', onSync)
})
</script>

<template>
  <section v-if="state">
    {{ state.label }}
  </section>
</template>
~~~

~~~lua
-- plugins/my_feature/client/main.lua
WebView.bridge('my_feature:client:requestSync', 'my_feature:server:requestSync')

Obelisk.onServer('my_feature:server:sync', function(payload)
    WebView.emit('my_feature:server:sync', payload)
end)
~~~

~~~lua
-- plugins/my_feature/server/main.lua
Obelisk.onClient('my_feature:server:requestSync', function(player)
    local characterId = CharacterService.getActiveCharacterId(player:getSource())
    if not characterId then return end

    player:emit('my_feature:server:sync', {
        label = 'Ready',
        characterId = characterId,
    })
end)
~~~

Open the page from server Lua with `WebView.openFor(player, '/MyFeature')`, or call `openPage` and `focus` separately. NUI payloads are user-controlled input; validate all resulting server requests.

## Commit multiple writes atomically

`Database.transaction` collects statements and sends the batch to the selected connector's native transaction API. `oblsk_connector`, `oxmysql`, and `ghmattimysql` support unguarded atomic batches; only `oblsk_connector` enforces a particular affected-row count for a guarded balance update. This guarded example therefore requires `oblsk_connector`. Set `db_connector` to select one started resource explicitly, or let the framework choose from its built-in order.

~~~lua
local ok, outcome = Database.transaction(function(tx)
    tx:add(
        'UPDATE bank_accounts SET balance = balance - ? WHERE id = ? AND balance >= ?',
        { amount, fromAccountId, amount },
        { expectedAffectedRows = 1 }
    )
    tx:add(
        'UPDATE bank_accounts SET balance = balance + ? WHERE id = ?',
        { amount, toAccountId },
        { expectedAffectedRows = 1 }
    )
end)

if not ok then
    return false, outcome
end
return true
~~~

Validate `amount` and both account records before queuing. The transaction callback cannot inspect write results or branch on them. `mysql-async` has no native transaction adapter and returns `false, 'unsupported'`. `oxmysql`, `ghmattimysql`, and third-party adapters reject batches containing `expectedAffectedRows` before dispatch. A callback error returns `false, 'not_started'`; an exception or missing definitive result from the native connector has an unknown outcome, so do not automatically retry it. The former pooled-query fallback was removed; use `Database.transaction`.

## Hook an action

Hooks registered for an action run in registration order. A synchronous before hook can return `false` to veto the handler.

~~~lua
Hooks.registerHook('action:before:garage:open', function(player, data)
    if MaintenanceMode.enabled then
        NotificationService.error(player, 'Garage', 'The garage is temporarily closed')
        return false
    end
    return true
end)

Hooks.registerHook('action:after:garage:open', function(player, data)
    print(('[garage] opened for source %s'):format(player:getSource()))
end)
~~~

An error in a hook is logged and does not veto the action. Action hooks are named `action:before:<actionId>` and `action:after:<actionId>`; the core also currently runs `interaction:use` and `notification:sent` hooks.

## Schedule a server action

Scheduled work is an ActionService action plus a row in `scheduled_jobs`. The scheduler checks every 30 seconds. Create a job once from the shipped admin Scheduler tab or an operator setup flow; calling `SchedulerService.create` unconditionally on every resource start inserts duplicates.

~~~lua
ActionService.register('my_feature:scheduled-cleanup', function(actor)
    -- Scheduler passes a system actor. Ignore direct player-triggered calls.
    if not actor or not actor.isSystem or not actor:isSystem() then return end

    CleanupService.run()
end, { label = 'Scheduled feature cleanup' })

-- Run once from an authorized setup action, not every boot:
local jobId = SchedulerService.create(
    'my_feature:scheduled-cleanup',
    'interval',
    { intervalSeconds = 900 }
)
~~~

The other schedule type is `'cron'`, configured with a standard five-field local-time expression such as `'0 4 * * *'`. Register an action before creating its job. Job failures use a bounded retry delay; a successful run updates `last_run_at`.

## Shipped code to compare

- `plugins/oblsk_banking/server/main.lua` registers ATM and branch actions, then opens and syncs NUI.
- `plugins/oblsk_shop/server/main.lua` registers shop interactions and relays purchases to the server.
- `plugins/oblsk_keybinds/server/main.lua` resolves account/character key overrides on the server.
- `plugins/oblsk_admin/server/scheduler.lua` validates admin-created schedules before calling `SchedulerService.create`.
- [ORM concepts](/concepts/orm) cover model/query behavior and migration patterns.
