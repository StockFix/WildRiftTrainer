# Define the Champion Stat Profile

- **Parent:** [Define the Individual Build Constructor MVP](./mvp-build-constructor-map.md)
- **Label:** `wayfinder:grilling`
- **Status:** closed
- **Assignee:** Ivan
- **Blocked by:** [Establish the Canonical Champion Roster and Stat Sources](./001-establish-canonical-champion-data.md)
- **Blocks:** [Prototype the MVP User Flow](./007-prototype-mvp-user-flow.md)

## Question

How should the MVP compute and explain a champion's per-stat profile at a selected level and role, including cohort membership, mean versus median or percentile, resource-specific stats, transformed champions, rounding, missing data, and the distinction between innate stats and item-added stats?

## Resolution comment

The champion stat profile is a descriptive comparison of innate stat quantities. It does not measure champion quality, kit power, gold efficiency, or expected performance.

### Cohort

- Inputs are patch, approved role, integer level from 1 through 15, and initial champion form.
- The cohort contains every champion approved for the selected role in the same patch, including multi-role champions.
- Every champion is evaluated at the same level with the patch-versioned growth formula. Linear growth cannot be assumed unless the source contract establishes it.
- Resource stats use a subcohort with the same role and resource type. Resourceless champions and unique resource systems are labelled not comparable.
- A transformed form is an explicit state variant. It does not replace the champion's initial form in the cohort.

### Included stats

The initial innate profile covers max health, health regeneration, attack damage, armor, magic resistance, attack speed, attack range, movement speed, and comparable resource capacity and regeneration.

Ability haste and flat or percentage physical and magic penetration remain typed build-state stats. They do not receive an innate index or percentile when their cohort baseline is zero. Conditional stats granted by abilities belong to explicit kit or form state, not the neutral innate profile.

### Calculation

For champion value `x` and cohort median `m`:

```text
medianIndex = x / m * 100
```

The median index is unavailable when `m = 0`. Percentile uses ascending average rank for ties, normalized so the lowest rank is 0 and the highest rank is 100:

```text
percentile = (averageRank(x) - 1) / (n - 1) * 100
```

Index and percentile require at least five valid values for the stat. A smaller cohort exposes raw values and an insufficient-sample state.

### Missing data and presentation

- Missing values are never imputed.
- A missing value excludes that champion only from the affected stat's cohort.
- Every stat reports valid count, expected cohort count, and coverage.
- If the selected champion lacks the value, that stat is unavailable.
- Calculations retain source precision. The UI rounds stat values and indices to two decimals and percentiles to an integer.
- Labels say above, equal to, or below the role median. A larger quantity is not automatically called better.

### Build impact

Every purchase or state checkpoint displays the innate value at the selected level and form, the current-step delta, cumulative build delta, and resulting total. The innate percentile remains fixed. The MVP does not compare an equipped champion total against an unequipped cohort.
