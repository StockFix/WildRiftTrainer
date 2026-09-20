# Wild Rift Trainer

Wild Rift Trainer is a web application to analyze *League of Legends: Wild Rift* champions, items and builds.

The product starts with a data MVP: gold efficiency, tier lists and build comparison per patch. Personalized recommendations based on game screenshots are planned for a later phase.

## State

The repository contains a working static catalog MVP with 241 champions and 238 patch-versioned item records, including visual assets, search, role filters and a theorycrafting-oriented interface. External statistical ingestion and persistence remain future phases.

## Documentation

- [`CONTEXT.md`](./CONTEXT.md): domain vocabulary.
- [`docs/specs/001-mvp-plataforma.md`](./docs/specs/001-mvp-plataforma.md): MVP functional specification.
- [`docs/architecture.md`](./docs/architecture.md): proposed architecture and system limits.
- [`docs/data-model.md`](./docs/data-model.md): data model and origin of statistics.
- [`docs/roadmap.md`](./docs/roadmap.md): delivery phases and exit criteria.
- [`docs/sdd/README.md`](./docs/sdd/README.md): index of detailed system design documents (SDD), including application boundaries, persistence and import operations.
- [`docs/OPEN-DECISIONS.md`](./docs/OPEN-DECISIONS.md): questionnaire for unresolved product, data, legal, UX and deployment decisions.
- [`docs/adr/0001-scope-and-data-provenance.md`](./docs/adr/0001-scope-and-data-provenance.md): decisions on scope and provenance.

## Run locally

The application is a dependency-free static site. With Node.js installed:

```bash
python3 -m http.server 4173
```

Open `http://127.0.0.1:4173/`. Run the domain checks with `npm test` and `npm run check`.

The repository is intentionally private and is not deployed publicly. Use the local server above when reviewing the current UI.

## Initial principles

1. Always show the patch and update date of each data.
2. Separate observed data, derived data and recommendations.
3. Do not present a build as universally optimal: the result depends on the patch, the sample and the context.
4. Keep the MVP deterministic and auditable before adding AI.
5. Do not build overlay or automation functions within the game without reviewing the applicable policies and obtaining a clear technical and legal basis.