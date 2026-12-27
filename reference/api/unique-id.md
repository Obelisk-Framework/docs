# UniqueIdService

**Side:** server.

`generate(pattern)` replaces pattern characters with generated values: `X` selects an uppercase letter or digit, `N` a digit, and `A` an uppercase letter. Other characters are copied unchanged. The generated sequence combines the current timestamp with a per-second clock sequence.

## Failure behavior

The service does not validate patterns and does not report errors for literals or empty patterns. Its source documents a 14-bit per-second sequence, with a stated limit of 16,384 unique IDs per second; callers should keep generation below that rate when uniqueness matters.

## Method declarations

<!-- api-methods:start -->

#### Server

| Method | Signature | Source note |
| --- | --- | --- |
| `UniqueIdService.generate` | <code>UniqueIdService.generate(pattern: string) → string</code> | Generate a unique formatted string from a pattern. Uses mixed-radix decomposition of a 46-bit counter (32-bit timestamp + 14-bit clockSeq). |

<!-- api-methods:end -->

## Example

```lua
local receiptId = UniqueIdService.generate('R-XXXX-NNNN')
-- Example shape: R-8J3K-0421
```

## Related methods

- [Storage](./storage.md) stores objects under caller-provided keys; it does not generate those keys.
