# SDD-10: Contextual item effectiveness and item synergy

- **Status:** partially accepted; only deterministic effect outputs and rule-level mechanical fit are in Spec 002
- **Goal:** estimate how effective a purchased item or ordered build is for a champion, patch, and enemy composition rather than ranking items by raw gold efficiency alone.

## Spec 002 boundary

The MVP does not implement the aggregate `contextualScore`, enemy response, observed performance, automatic alternatives, or subjective weighting described below. It implements only:

- explicit-stat efficiency kept separate from effects;
- nominal and effective champion stat deltas;
- deterministic stateful effect outputs;
- independent `compatible`, `conditional`, `conflict`, or `unknown` mechanical-fit contributions.

The remaining design is retained for a future recommendation effort and requires a new accepted specification.

## Why this exists

Raw gold efficiency measures the value of explicit stats for their price. It does not answer whether those stats are useful for a specific champion, whether a passive is activated by the rest of the build, whether an item is redundant, or whether the enemy composition creates a high-value counter requirement.

The product's central result is therefore a set of separate but composable signals:

1. **Raw stat efficiency:** value of explicit stats divided by cost.
2. **Champion fit:** how well the item stats and effects match the champion's kit, role and intended damage profile.
3. **Build synergy:** incremental value created by combining this item with already-owned items.
4. **Enemy response value:** value created by answering confirmed enemy threats.
5. **Stat redundancy:** value lost because the build over-invests in a stat or effect.
6. **Observed performance:** win rate, pick rate and sample size for the matching context.

No single signal may silently replace the others.

## Inputs

- patch and patch-specific champion data;
- champion level or level range when required;
- champion role and build order;
- item definitions, explicit stats, passives, actives and tags;
- current build state at each purchase step;
- allied and enemy champions when known;
- enemy items when known;
- enemy-derived threat tags;
- gold budget and available item candidates;
- observed statistics with source and sample metadata;
- versioned synergy and threat rules.

## Effectiveness model

For item `x` purchased after build state `B`:

```text
rawEfficiency(x) = explicitStatValue(x, patch) / cost(x)

championFit(x, champion, role) = weighted match between item effects and champion needs

synergyDelta(x, B) = value(build(B + x)) - value(build(B)) - standaloneValue(x)

counterValue(x, threats) = weighted coverage of confirmed enemy threats

redundancyPenalty(x, B) = penalty for duplicate or low-marginal stats

contextualScore(x) =
    w_raw * normalized(rawEfficiency(x))
  + w_fit * championFit(x)
  + w_synergy * synergyDelta(x, B)
  + w_counter * counterValue(x, threats)
  - w_redundancy * redundancyPenalty(x, B)
```

The weights and normalization are patch- and product-versioned. The UI must expose them rather than presenting the score as objective truth.

## Synergy categories

### Stat conversion

An item becomes more valuable when an existing champion or item converts one stat into another. Example: mana scaling, health scaling, attack damage conversion or ability haste affecting a specific rotation.

### Ability pattern

An item is more valuable when its stats and effect match the champion's damage type, attack pattern, range, cooldown profile or resource system.

### Effect enabling

An item activates, stacks or improves an effect from another item. The model records the enabling condition, required stacks, time horizon and whether the condition is guaranteed, probable or situational.

### Sequencing

The same final build can have different value depending on purchase order. The model evaluates each prefix of the build, not only the completed six-item set.

### Counter coverage

An item gains contextual value when it addresses a confirmed enemy threat such as healing, magic burst, armor, magic resistance, crowd control, critical damage or a frontline health pool.

### Redundancy and opportunity cost

A high raw-efficiency item can still be weak if it duplicates capped, inaccessible or already-saturated stats. The model records marginal contribution and the best excluded alternative.

## Data representation

A synergy rule contains:

- stable rule ID;
- patch range;
- trigger conditions;
- affected champions, items, stats or tags;
- guaranteed or conditional classification;
- input variables;
- score contribution or qualitative explanation;
- counterexamples and exclusions;
- confidence and source;
- tests;
- rule version.

Rules are not free-form prompts. They are executable, reviewable domain data.

## Result contract

Every item or build evaluation returns:

- raw efficiency and its breakdown;
- contextual score and score version;
- champion-fit explanation;
- synergy contributions;
- counter contributions;
- redundancy penalties;
- observed-statistics panel, if available;
- missing inputs;
- warnings and confidence;
- top alternatives under the same budget and context.

If enemy composition is absent, counter value is `unknown`, not zero. If the champion level or build order is absent, affected rules are marked unavailable.

## Avoiding false precision

- Do not convert subjective usefulness into a fake percentage.
- Keep raw gold efficiency separate from contextual effectiveness.
- Show ranges or qualitative labels when a rule is conditional.
- Never infer enemy composition from a screenshot that has not been confirmed.
- Do not use win rate to prove that a synergy caused a win.

## Acceptance criteria

- The same item can have different contextual scores for different champions, builds and enemy compositions.
- A user can inspect every contribution to a score.
- Missing enemy data does not create a false counter score.
- Purchase order changes the result when sequencing rules require it.
- A raw gold-efficiency tier list remains available separately.
- Every score can be reproduced from a patch, input state and rule version.

## Source notes

The raw item data model and patch-specific item variants are compatible with the structure visible in [Wild Rift Gold Efficiency](https://changchiyou.github.io/wildrift-gold-efficiency/en-US/7.2e/) and its versioned data repository at [changchiyou/wildrift-gold-efficiency](https://github.com/changchiyou/wildrift-gold-efficiency). Those values are treated as an importable reference dataset, not as an unquestionable official source.
