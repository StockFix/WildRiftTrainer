# SDD-03: Gold Efficiency and Contextual Effectiveness Inputs

- **Status:** proposed
- **Objective:** define transparent raw gold-efficiency calculations and the inputs used by contextual item effectiveness.

## Calculation scope

Gold efficiency answers: "How much gold do this item's explicit stats represent using this patch's base values?" It does not answer which item wins the most games, whether a passive is useful for a champion, or whether an item is correct against a specific enemy composition.

Wild Rift Trainer therefore keeps two layers separate:

1. **Raw gold efficiency:** the published stat-value calculation.
2. **Contextual item effectiveness:** champion fit, build synergy, counter value, redundancy and observed performance.

The second layer is defined in `10-contextual-item-effectiveness.md` and must not overwrite the first layer.

## Base values

Each patch has a `GoldValueTable`. The table may contain:

- attack damage;
- ability power;
- max health;
- armor;
- magic resistance;
- attack speed;
- critical chance;
- movement speed;
- ability haste;
- physical and magic penetration;
- other quantifiable stats only when a defensible base exists.

Each value must identify its source, derivation method, confidence and patch.

The initial reference dataset is the versioned data published by [Wild Rift Gold Efficiency](https://changchiyou.github.io/wildrift-gold-efficiency/en-US/7.2e/). We import its inputs, recompute its formulas, compare the result and retain the external value as a reference. We do not treat a precomputed number as an official Riot Games guarantee.

## Formula

For an item `i`:

```text
statValue(i) = Σ quantity(stat) × goldPerPoint(stat)
goldEfficiency(i) = statValue(i) / itemCost(i) × 100
```

For a build:

```text
buildStatValue = Σ statValue(item)
buildCost = Σ itemCost(item)
buildEfficiency = buildStatValue / buildCost × 100
```

The sum must respect game restrictions. Incompatible items, unauthorized duplicates or components used as final items generate a domain error.

## Passive and active effects

Passives and actives are stored as structured effects with tags, conditions and variants. They are shown separately from explicit-stat efficiency.

A passive may enter a quantitative calculation only when there is an approved, documented, patch-specific function. Conditional variants must declare their state, for example stacks, level, target type or trigger. The system must never assign an arbitrary value to produce a more attractive percentage.

## Result states

- `complete`: all included explicit statistics have a value.
- `partial`: a value is missing, but a clearly labelled subtotal or range can be displayed.
- `unavailable`: there is not enough basis to calculate.
- `superseded`: a calculation for a later patch or table exists.
- `referenceMismatch`: the imported amount differs from our recomputation and needs review.

## Contextual inputs

The raw result is consumed by the contextual model together with:

- champion stats and role for the selected patch;
- current build prefix and purchase order;
- item effects and interaction tags;
- enemy threat tags when known;
- available alternatives under the same budget;
- observed win rate and sample size for the same context.

Gold efficiency is evidence about price-to-stats value, not a proxy for total combat value.

## Rounding

Internal calculations retain decimal precision. The API may return full precision within its contract. The UI displays a rounded number and provides the breakdown and source table.

## Edge cases

- Zero cost: invalid for a purchasable item.
- Negative statistic: valid only if explicitly defined by the model.
- Item without explicit stats: zero raw stat efficiency, while contextual value remains separately evaluable.
- Provisional base value: the result inherits the warning.
- Patch changes: never reuse an old table silently.
- Missing passive conditions: do not assign a complete passive value.

## Presentation

The UI shows cost, estimated stat value, percentage, status, table used and included statistics. It may use "most efficient" only within the same patch, stat set and calculation version.

For contextual evaluations, the UI shows raw efficiency, contextual score, synergy contributions, counter contributions, redundancy penalties and missing inputs as separate sections.

## Testing

Cover every supported stat, sums of multiple stats, items without stats, incomplete tables, patch changes, rounding, invalid costs, incompatible builds, passive variants and mismatches against imported reference values.

## Exit criteria

- The result can be recalculated from saved inputs.
- No passive value enters without a documented rule.
- A user can inspect the complete breakdown.
- Two executions with the same inputs produce exactly the same result.
- The raw metric remains distinguishable from contextual effectiveness.
