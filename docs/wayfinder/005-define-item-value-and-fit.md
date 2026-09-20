# Define Item Value, Stateful Effects, and Champion Fit

- **Parent:** [Define the Individual Build Constructor MVP](./mvp-build-constructor-map.md)
- **Label:** `wayfinder:grilling`
- **Status:** closed
- **Assignee:** Ivan
- **Blocks:** [Define the Manual Patch Update Workflow](./006-define-manual-patch-update-workflow.md), [Prototype the MVP User Flow](./007-prototype-mvp-user-flow.md)

## Question

Which item contributions belong to raw stat value, raw gold efficiency, champion stat impact, and qualitative champion fit; which passives or transformations are deterministic enough for the MVP; and how must stateful items such as Manamune expose purchase time, stacks, scenarios, uncertainty, and rule versions without mixing distinct metrics?

## Resolution comment

The MVP publishes four separate result families: explicit-stat value, raw gold efficiency, champion stat impact, and qualitative mechanical fit. None silently replaces or modifies another.

### Stat prices

For a basic component that isolates one stat:

```text
goldPerPoint = componentCost / statQuantity
```

A mixed component may derive one stat only by subtracting values already established independently. Circular derivations and manual estimates are forbidden. A stat that cannot be isolated remains unpriced, with the failed derivation and missing evidence documented for later review.

Every price identifies patch, component, formula, source, confidence, and table version.

### Explicit-stat efficiency

Only explicit, unconditional stats of the item's current form enter the headline:

```text
rawStatValue = Σ explicitQuantity(stat) × goldPerPoint(stat)
rawGoldEfficiency = rawStatValue / itemCost × 100
```

Passives, actives, conditional effects, and qualitative utility remain separate even when measurable. An item without explicit stats has `0% explicit-stat efficiency` and a prominent excluded-effects notice; this does not mean the item has no value.

When a stat price is missing, the result is partial. It exposes known stat value, known minimum percentage, priced and unpriced contributions, and coverage. The minimum cannot be labelled total efficiency.

### Purchase-step results

Each purchase exposes:

1. standalone efficiency of the resulting complete item;
2. marginal efficiency of the transaction;
3. cumulative explicit-stat efficiency of the current build.

```text
marginalEfficiency =
  (rawStatValueAfter - rawStatValueBefore) / transactionCost × 100

buildEfficiency =
  currentInventoryRawStatValue / cumulativeSpend × 100
```

Percentages are never averaged. Zero and negative marginal deltas remain visible because an upgrade may spend gold on excluded effects. Calculations retain full precision and presentation rounds to two decimals.

### Effect panel

Passives and actives may report measurable outputs such as damage, shielding, healing, duration, cooldown, stacks, or transformed stats. Qualitative utility is described without invented currency.

A numerical effect requires a patch-specific formula, explicit inputs, typed measurable output, known activation conditions, sources, and tests. Effects that require assumptions about player behavior, targets, or enemy state remain descriptive or unknown. A gold equivalent appears only under a separately approved, reproducible valuation rule and never enters raw efficiency.

### Stateful items

- Actual explicit stack inputs determine the current state.
- Reaching a patch-defined threshold triggers the corresponding item transformation.
- Initial and fully charged scenarios appear alongside the actual state.
- Purchase order alone never grants an efficiency bonus or predicts stack completion.
- Missing required state makes only the affected contribution partial or unknown.

### Champion impact and fit

Item impact separates nominal item contribution from the effective champion-state delta after deterministic caps, conversions, or multiplicative rules.

Champion fit consists of independent rule contributions labelled `compatible`, `conditional`, `conflict`, or `unknown`. MVP rules cover resource and range compatibility, documented ability ratios, stat conversions, and the champion's mechanical ability to activate an effect. They exclude enemy composition, observed win rate, and meta preference.

Absence of a rule means unknown, never low fit. Every contribution identifies a stable rule, patch range, conditions, evidence, confidence, exclusions, and tests. There is no aggregate fit score.

### Reproducibility

Every result identifies the game patch, gold-value table, inventory and stat-rule version, effect-rule version, fit-rule version, sources, and explicit input state.
