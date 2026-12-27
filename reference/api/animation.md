# AnimationService

**Side:** client.

Registers animation dictionaries and clips under an ID, then plays or stops them on the local player ped. A config uses `dict` and `anim`; optional `blendIn`, `blendOut`, `duration`, and `flags` values default to `4.0`, `4.0`, `-1`, and `0`. Duration `-1` loops the animation.

## Failure behavior

An unknown ID, unavailable local ped, or animation dictionary that does not load within five seconds results in a silent no-op. The service does not return a success value.

## Method declarations

<!-- api-methods:start -->

#### Client

| Method | Signature | Source note |
| --- | --- | --- |
| `AnimationService.play` | <code>AnimationService.play(id)</code> | Play a registered animation on the local ped. Looping anims (duration=-1) are skipped if already playing. |
| `AnimationService.register` | <code>AnimationService.register(id, config)</code> | Register a named animation any plugin can play by id. config: { dict, anim, blendIn?, blendOut?, duration?, flags? } duration = -1 means looping; positive = one-shot ms. |
| `AnimationService.stop` | <code>AnimationService.stop(id)</code> | Stop a looping animation started via play(). |

<!-- api-methods:end -->

## Example

```lua
AnimationService.register('phone:check', {
    dict = 'cellphone@',
    anim = 'cellphone_text_read_base',
    duration = -1,
})
AnimationService.play('phone:check')
-- Later, when the interaction ends:
AnimationService.stop('phone:check')
```

## Related methods

- [InteractionService](./interaction.md) can trigger a server action that starts a client animation.
- [WebView](./webview.md) owns the separate NUI focus and page lifecycle.
