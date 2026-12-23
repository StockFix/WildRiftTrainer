# ADR 0008: Candidate source-efficiency aggregation for the 7.3b local builder

- Status: accepted for the local candidate demo only
- Date: 2026-10-19
- Scope: source-reported `amount` percentages in the frozen 7.3b build maker

## Context

ADR 0007 forbids evaluating the source `formula` field or independently pricing stats. The source records do publish `amount` as a percentage, but a build view still needs a truthful combined summary and prefix path. This decision aggregates only those already-published percentages and does not execute or reconstruct their formulas.

## Decision

For a source item with a finite positive direct `cost` and a parseable source `amount` written as a percent, display that value as “source-reported stat efficiency.” Never evaluate `formula`.

For an ordered prefix of comparable records, display the cost-weighted source summary:

`combined percent = sum(item direct cost × source-reported percent) / sum(item direct cost)`

This is a weighted descriptive aggregate, not an independently evaluated gameplay gold-efficiency formula. It is only shown when every item in the selected prefix has a comparable source percentage and a positive finite cost. Otherwise the combined value is unavailable and the UI explains the incomplete evidence; no known-subset percentage is presented as the whole build. The same selected set has the same final aggregate under every order. Prefix percentages and the displayed sequence change with order; no purchase-time quality, affordability, synergy, or gameplay recommendation is inferred.

## Build and item constraints

- The local draft accepts at most six item records and rejects repeated item IDs. This is a local authoring rule, not a statement that Wild Rift universally prohibits duplicates.
- A ready draft has exactly six unique IDs and exactly one record whose retained source category is `BOOTS`; the other five must not be in that source category. Category is not inferred from item name, artwork, or cost.
- Empty and incomplete drafts remain editable. A six-item draft without a boots category record is explicitly not ready. No selected item is implicitly removed or reordered.
- Purchases are completed direct items at full listed cost. Recipes, upgrades, boot enchantments, and match-time purchase legality are not modeled.

## Provenance and language

All values remain local candidate evidence for the frozen 7.3b source artifact. Preserve source URL, capture date, source revision and artifact hash. The item capture is community source data, not independently verified Riot data. Exclude passive/active effects, champion level growth, and synergy from this efficiency summary. Do not call the result optimal, recommended, or game-effective.

## Consequences

The UI may show standalone cited percentages, a cost-weighted descriptive prefix aggregate, and the ordered prefix path without violating ADR 0007's no-formula-execution boundary. This does not amend the public Spec 002 calculation contract or unblock the public manifest.
