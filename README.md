# Wild Rift Trainer

Wild Rift Trainer is a patch-aware build constructor for *League of Legends: Wild Rift*.

The accepted MVP guides a player through legal purchases and state checkpoints, explains cost and explicit-stat efficiency, shows champion stat changes, and replays the same timeline against the previous patch. Public statistics, automatic recommendations, OCR, 5v5 analysis, and runes are deferred.

## State

The repository currently contains a legacy static prototype and the accepted product definition. Its 241-record champion catalog is invalid: it imported PC League records and Jade variants rather than a Wild Rift roster. Do not use it as gameplay truth.

The next implementation replaces that prototype with a React/TypeScript/Vite static application, verified immutable patch snapshots, and a guided Node.js/TypeScript update command.

## Documentation

- [`CONTEXT.md`](./CONTEXT.md): domain vocabulary.
- [`docs/specs/002-individual-build-constructor-mvp.md`](./docs/specs/002-individual-build-constructor-mvp.md): accepted MVP functional specification and acceptance scenarios.
- [`docs/architecture.md`](./docs/architecture.md): accepted architecture and system limits.
- [`docs/data-model.md`](./docs/data-model.md): patch, timeline, snapshot and publication data model.
- [`docs/roadmap.md`](./docs/roadmap.md): delivery phases and exit criteria.
- [`docs/sdd/README.md`](./docs/sdd/README.md): index of detailed system design documents (SDD), including application boundaries, persistence and import operations.
- [`docs/OPEN-DECISIONS.md`](./docs/OPEN-DECISIONS.md): resolved product-decision register.
- [`docs/source-register.md`](./docs/source-register.md): accepted and excluded source roles.
- [`docs/adr/0001-scope-and-data-provenance.md`](./docs/adr/0001-scope-and-data-provenance.md): decisions on scope and provenance.
- [`docs/adr/0002-static-typed-mvp-and-verified-snapshots.md`](./docs/adr/0002-static-typed-mvp-and-verified-snapshots.md): accepted technical and publication architecture.
- [`docs/migrations/001-replace-invalid-catalog.md`](./docs/migrations/001-replace-invalid-catalog.md): required legacy-catalog replacement.

## Run locally

The current legacy prototype can be inspected with:

```bash
python3 -m http.server 4173
```

Open `http://127.0.0.1:4173/`. Run the legacy checks with `npm test` and `npm run check`.

The prototype is not an accepted data release and must not be deployed as the MVP.

## Product principles

1. Always show the patch and update date of each data.
2. Separate observed data, derived data and recommendations.
3. Do not present a build as universally optimal: the result depends on the patch, the sample and the context.
4. Keep the MVP deterministic and auditable before adding AI.
5. Do not treat public accessibility or attribution as a reuse licence.
6. Do not build overlay or automation functions within the game without reviewing the applicable policies and obtaining a clear technical and legal basis.