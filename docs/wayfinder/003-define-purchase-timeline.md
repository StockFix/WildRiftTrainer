# Define the Legal Purchase Timeline

- **Parent:** [Define the Individual Build Constructor MVP](./mvp-build-constructor-map.md)
- **Label:** `wayfinder:grilling`
- **Status:** closed
- **Assignee:** Ivan
- **Blocks:** [Prototype the MVP User Flow](./007-prototype-mvp-user-flow.md)

## Question

What exact events, inventory rules, component consumption, boot and enchantment rules, slot limits, reorder behavior, sale behavior, gold accounting, timestamps, stacks, and invalid states must an ordered purchase timeline represent so every intermediate build state is legal and reproducible?

## Resolution comment

The MVP models an acquisition-only plan with two event types:

1. **Purchase:** buys a component, completed item, boot upgrade, or enchantment and changes inventory and cumulative spend.
2. **State checkpoint:** changes explicit non-purchase inputs such as champion level, game minute, or item stacks without spending gold.

### Inventory and recipes

- Every state has at most six occupied slots.
- Components occupy slots until an upgrade atomically consumes the selected components, releases their slots, and charges only the remaining recipe cost.
- A completed item may also be bought directly for its full cost without recording its components first.
- The build has at most one boot line. Boots, upgrades, and enchantments replace the previous state in that line according to patch-specific recipes and continue to occupy one slot.
- Duplicate components, item limits, boot restrictions, and mutually exclusive families are validated by explicit patch-versioned rules. A blanket no-duplicate rule is incorrect.
- Sales, refunds, undo operations, and item replacement after sale are outside the MVP.

### Gold and temporal state

- The timeline records incremental cost and cumulative spend. It does not simulate income or validate whether a player had enough gold at a given minute.
- Time, level, and stacks are required only by rules that use them.
- If required temporal inputs are absent, the affected contribution is unknown or partial. The UI may show explicit newly purchased and fully charged scenarios but cannot guess progression from purchase order.
- Optional state checkpoints make transformations such as Manamune to Muramana visible even when no purchase occurs.

### Editing and validity

- Every legal prefix is an analyzable draft.
- A complete build contains five completed non-boot items and the patch-required completed boot line.
- Reordering or deletion is allowed only when the resulting complete timeline remains legal. An illegal edit is blocked with the violated rule and affected step.
- Item absence from the selected patch, invalid recipes, excess slots, forbidden duplicates, incompatible families, or a second boot line make the purchase path invalid.
- Missing gold-value, stat, or temporal calculation inputs produce a labelled partial result; they do not make an otherwise legal purchase path invalid.

Every state is reproduced by replaying events from an empty inventory under one patch and one version of the inventory rules.
