# Initial roadmap

## Phase 0: documentation foundation

- MVP functional specification.
- Domain vocabulary.
- Architecture and data model.
- Scope and data-provenance ADR.
- Detailed SDDs for data, calculations, UX, sources, contextual effectiveness and future analysis.

**Output:** The team can discuss the product using common terms and identify open decisions. Application service, persistence/publication and operator import contracts are also defined in SDD-12 through SDD-14.

## Phase 1: deterministic patch-data core

- Configure the web application and automated quality checks.
- Create fixtures from one supported patch.
- Implement champion, item, patch and build entities.
- Import and validate item and base-stat data from a versioned Gold Efficiency dataset.
- Implement raw gold efficiency with independent recomputation.
- Implement the build calculator.

**Output:** A manually entered build produces reproducible raw-stat results for a selected patch.

## Phase 2: source adapters and statistical context

- Implement the statsWR-style champion-stat adapter behind a canonical import contract.
- Store role-specific win rate, pick rate and ban rate snapshots with source metadata.
- Add explicit champion-name and patch mappings.
- Add source layout-change detection and offline fixtures.
- Add filters for patch, role, rank, region and minimum games.

**Output:** A source failure cannot remove the last approved snapshot, and imported statistics can be audited.

## Phase 3: contextual item effectiveness

- Model champion fit and champion stats by patch.
- Model item effects, passive variants and activation conditions.
- Evaluate build prefixes and purchase order.
- Add synergy deltas, stat redundancy and opportunity cost.
- Add enemy composition tags and counter coverage when composition data is manually supplied.
- Keep raw efficiency, contextual effectiveness and observed performance as separate signals.
- Provide explainable alternatives under the same budget.

**Output:** The user can see how effective purchased items are for a champion, build state and known enemy composition, with every contribution explained.

## Phase 4: explorer and rankings

- Champion pages with context filters.
- Item catalog and raw gold-efficiency tier list.
- Build rankings by win rate, popularity and contextual score.
- Build comparator.
- Sample, date, patch and source indicators.

**Output:** A player can compare data without mixing patches or contexts.

## Phase 5: post-game analysis, future only

- Permitted screenshot upload.
- Assisted OCR and manual confirmation.
- Player-row identification with explicit confirmation.
- Threat detection from confirmed composition.
- Post-game report on itemization opportunities.

This phase is deliberately outside the current MVP.

## Explicitly out of scope for now

- TypeSafe System One Models or Jev.
- Taking decisions from user screenshots.
- Continuous screen reading.
- Real-time overlay.
- Automation inside the game client.
- Unauthorized integration with private services.

Any future OCR or Jev work requires a separate security, privacy, policy and architecture review.
