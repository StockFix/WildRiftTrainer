# SDD-03: Gold Efficiency

- **Status:** proposed
- **Objective:** define a transparent calculation of explicit statistical value.

## Calculation scope

Gold efficiency answers: "How much gold do the item's explicit stats represent using this patch's base values?" It doesn't answer: "Which object wins the most games?" nor does it automatically include utility, passives, actives or synergy.

## Base values

Each patch has a `GoldValueTable`. The table may contain:

- attack damage;
- ability power;
- vida;
- armadura;
- magic resistance;
- attack speed;
- critical chance;
- movement speed;
- penetration or other quantifiable statistics if a defensible base exists.

Each value must indicate origin, derivation method, and confidence level.

## Formula

For an `i` object:

```text
statValue(i) = Σ cantidad(stat) × goldPerPoint(stat)
goldEfficiency(i) = statValue(i) / itemCost(i) × 100
```
For a build:

```text
buildStatValue = Σ statValue(item)
buildCost = Σ itemCost(item)
buildEfficiency = buildStatValue / buildCost × 100
```
The sum must respect the restrictions of the game. Incompatible objects, unauthorized duplicates or components instead of final ones generate a domain error.

## Result states

- `complete`: all explicit statistics have value.
- `partial`: A rating is missing, but a clearly labeled range or subtotal can be displayed.
- `unavailable`: there is not enough basis to calculate.
- `superseded`: A calculation of a subsequent patch or table exists.

## Passive and active

Passives and actives are displayed as text and tags. They only enter the formula when there is an approved, documented and context-specific quantitative function. An arbitrary value will not be assigned to produce a more attractive percentage.

## Rounding

Internal calculations retain decimal precision. The API may return full precision limited by contract. The UI displays a rounded number and allows you to open the breakdown.

## Borderline cases

- Zero cost: invalid for a purchasable item.
- Negative statistic: valid only if the model explicitly defines it.
- Item without stats: zero explicit efficiency, but tactical value not evaluated.
- Provisional base value: the result inherits the warning.
- Patch changes: never reuse old table silently.

## Presentation

The UI should show cost, estimated value, percentage, status, table used and list of included statistics. The phrase "most efficient" can only be used within the same defined patch and stat set.

## Testing

Covering every stat, sum of multiple stats, items without stats, incomplete table, patch changes, rounding, invalid cost, and builds with incompatible items.

## Exit criteria

- The result can be recalculated from saved inputs.
- No passive value enters without justification.
- A user can inspect the breakdown.
- Two executions with the same inputs produce exactly the same result.