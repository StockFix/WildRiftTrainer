# Repository instructions

## Mission

Wild Rift Trainer is a web application for analyzing Wild Rift champions, items, and builds using patch-versioned data, reproducible calculations, and explainable recommendations.

## Documents to be read

Before changing the domain, read `CONTEXT.md`.
Before implementing a capability, read the corresponding SDD in `docs/sdd/` and the functional specification in `docs/specs/`.
Decisions that are difficult to reverse live in `docs/adr/`.

## Quality rules

- All gameplay data must indicate patch, source, capture date and available context.
- Do not mix statistics from different patches, regions, ranks or roles.
- Separate observed data, derived data and recommendations.
- Prefer deterministic, pure and reproducible calculations.
- Do not present statistical correlation as causality.
- Do not hide small samples, partial data or uncertainty.
- All imports must be validated before being published.
- Historical snapshots are immutable; an update creates a new version.
- Tests should cover observable behavior and domain edge cases.
- Every task ends with tests executed, documentation updated, and the state of the repository clean, except for intentional changes.

## Security and compliance

- Do not store Riot credentials or ask for user passwords.
- Do not implement automation of actions within the game.
- Do not implement overlay in real time without a specific decision on security, policies and architecture.
- Review conditions of use of any external source before automating their ingestion or redistributing their data.
- Treat game captures as potentially sensitive data and delete them according to the defined retention policy.

## Initial scope

The MVP is the individual build constructor defined in `docs/specs/002-individual-build-constructor-mvp.md`: verified champion and item catalogs, legal purchase timelines, champion stat profiles, explicit-stat efficiency, deterministic effect outputs, mechanical-fit explanations, and active-versus-previous patch replay. Public statistics, rankings, tier lists, automatic recommendations, runes, OCR, 5v5 analysis, accounts, and monetization are later phases.

## Documentation changes

If an implementation contradicts an SDD, update the SDD first or register an ADR. Do not resolve contradictions solely in code.