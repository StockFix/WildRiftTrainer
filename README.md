# Wild Rift Trainer

Wild Rift Trainer is a web application to analyze *League of Legends: Wild Rift* champions, items and builds.

The product starts with a data MVP: gold efficiency, tier lists and build comparison per patch. Personalized recommendations based on game screenshots are planned for a later phase.

## State

The repository contains the initial specification and architectural documentation. There is no implementation yet.

## Documentation

- [`CONTEXT.md`](./CONTEXT.md): domain vocabulary.
- [`docs/specs/001-mvp-plataforma.md`](./docs/specs/001-mvp-plataforma.md): MVP functional specification.
- [`docs/architecture.md`](./docs/architecture.md): proposed architecture and system limits.
- [`docs/data-model.md`](./docs/data-model.md): data model and origin of statistics.
- [`docs/roadmap.md`](./docs/roadmap.md): delivery phases and exit criteria.
- [`docs/sdd/README.md`](./docs/sdd/README.md): index of detailed system design documents (SDD), including application boundaries, persistence and import operations.
- [`docs/adr/0001-scope-and-data-provenance.md`](./docs/adr/0001-scope-and-data-provenance.md): decisions on scope and provenance.

## Initial principles

1. Always show the patch and update date of each data.
2. Separate observed data, derived data and recommendations.
3. Do not present a build as universally optimal: the result depends on the patch, the sample and the context.
4. Keep the MVP deterministic and auditable before adding AI.
5. Do not build overlay or automation functions within the game without reviewing the applicable policies and obtaining a clear technical and legal basis.