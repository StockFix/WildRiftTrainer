# SDD-03: Gold Efficiency and Contextual Effectiveness Inputs

- **Status:** accepted for Spec 002
- **Objective:** define transparent raw gold-efficiency calculations and the inputs used by contextual item effectiveness.

## Calculation scope

Gold efficiency answers: "How much gold do this item's explicit stats represent using this patch's base values?" It does not answer which item wins the most games, whether a passive is useful for a champion, or whether an item is correct against a specific enemy composition.

Wild Rift Trainer therefore keeps two layers separate:

1. **Raw gold efficiency:** the published stat-value calculation.
2. **Separate evaluation panels:** measurable effects, nominal/effective champion impact, and rule-level mechanical fit.

Enemy counter value, observed performance, and an aggregate contextual score are deferred.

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

For a current build state:

```text
buildStatValue = Σ statValue(item)
buildCost = Σ itemCost(item)
buildEfficiency = buildStatValue / buildCost × 100
```

For one purchase transaction:

```text
marginalEfficiency =
  (statValueAfter - statValueBefore) / transactionCost × 100
```

The sum must respect game restrictions. Incompatible items, unauthorized duplicates or components used as final items generate a domain error.

## Passive and active effects

Passives and actives are stored as structured effects with tags, conditions and variants. They are shown separately from explicit-stat efficiency.

A passive never enters raw gold efficiency. It may produce a separate numerical effect only when an approved, documented, patch-specific function has explicit inputs and a measurable output.

## Result states

- `complete`: all included explicit statistics have a value.
- `partial`: a value is missing; show known subtotal, known minimum percentage, coverage, and unpriced contributions.
- `unavailable`: there is not enough basis to calculate.
- `superseded`: a calculation for a later patch or table exists.
- `referenceMismatch`: the imported amount differs from our recomputation and needs review.

## Separate evaluation inputs

The raw result is consumed by the contextual model together with:

- champion stats and role for the selected patch;
- current build prefix and purchase order;
- item effects and interaction tags;
- explicit level, form, time, and stack state;
- patch-versioned effect and mechanical-fit rules.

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

The UI shows raw efficiency, effect outputs, nominal/effective stat changes, mechanical-fit contributions, and missing inputs as separate sections. It does not produce one aggregate contextual score.

## Testing

Cover every supported stat, sums of multiple stats, items without stats, incomplete tables, patch changes, rounding, invalid costs, incompatible builds, passive variants and mismatches against imported reference values.

## Exit criteria

- The result can be recalculated from saved inputs.
- No passive value enters without a documented rule.
- A user can inspect the complete breakdown.
- Two executions with the same inputs produce exactly the same result.
- The raw metric remains distinguishable from contextual effectiveness.
