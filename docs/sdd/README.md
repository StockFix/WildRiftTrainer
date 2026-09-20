# SDD: System Design Index

## Purpose

These documents describe how Wild Rift Trainer should work before writing the implementation. They are design contracts, not a guarantee that all data is provided by an external source.

## Reading order

1. `00-system-context.md`: limits, actors, flows and global states.
2. `01-domain-and-data.md`: entities, invariants and versioning.
3. `02-data-pipeline.md`: import, validation, publication and audit.
4. `03-gold-efficiency.md`: formulas and treatment of uncertainty.
5. `04-build-explorer-calculator.md`: catalog, calculator and comparison.
6. `05-rankings-and-tier-lists.md`: statistics, filters and sorting.
7. `06-match-analysis-ocr.md`: Capture, OCR and human review.
8. `07-recommender.md`: Threat and recommendation engine.
9. `08-api-and-frontend.md`: Application contracts and UX.
10. `09-testing-security-operations.md`: quality, security, observability and deployment.

## State

- `proposed`: designed but not implemented.
- `accepted`: valid decision for the next implementation.
- 'in review': requires a team decision.
- `obsolete`: replaced by another SDD or ADR.

All SDDs in this index are in `proposed` state until an implementation validates them.

## Conventions

- Identifiers are stable and do not depend on the translated name.
- Monetary amounts of items are expressed in whole gold.
- Percentages are stored as decimal values or base points, but are presented rounded only in the interface.
- Each result that may influence a player's decision must include an explanation and provenance.