# SDD: System Design Index

## Purpose

These documents describe how Wild Rift Trainer should work before writing the implementation. They are design contracts, not a guarantee that all data is provided by an external source.

## Reading order

1. `00-system-context.md`: limits, actors, flows and global states.
2. `01-domain-and-data.md`: entities, invariants and versioning.
3. `02-data-pipeline.md`: import, validation, publication and audit.
4. `03-gold-efficiency.md`: formulas and treatment of uncertainty.
5. `04-build-explorer-calculator.md`: guided purchase timeline, calculator and patch replay.
6. `05-rankings-and-tier-lists.md`: deferred statistics, filters and sorting.
7. `06-match-analysis-ocr.md`: deferred screenshot extraction and human review.
8. `07-recommender.md`: deferred threat rules and contextual suggestions.
9. `08-api-and-frontend.md`: static application contracts and UX.
10. `09-testing-security-operations.md`: quality, security, observability and deployment.
11. `10-contextual-item-effectiveness.md`: the core item and build effectiveness model.
12. `11-source-adapters-and-patch-data.md`: verified field pipeline and patch-data contracts.
13. `12-application-services-and-composition.md`: use cases, ports and composition boundaries.
14. `13-persistence-and-publication.md`: immutable storage and atomic publication.
15. `14-operator-import-workflow.md`: human approval and data-quality workflow.
16. `15-catalog-assets-and-interface.md`: obsolete legacy catalog decision and migration warning.

## State

- `proposed`: designed but not implemented.
- `accepted`: valid decision for the next implementation.
- 'in review': requires a team decision.
- `obsolete`: replaced by another SDD or ADR.

SDDs 00–04, 08–09, and 11–14 are accepted for Spec 002 after reconciliation. SDD-10 is accepted only for mechanical-fit rules explicitly included by Spec 002. SDDs 05–07 are deferred. SDD-15 is obsolete.

## Conventions

- Identifiers are stable and do not depend on the translated name.
- Monetary amounts of items are expressed in whole gold.
- Percentages are stored as decimal values or base points, but are presented rounded only in the interface.
- Each result that may influence a player's decision must include an explanation and provenance.