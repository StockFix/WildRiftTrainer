# MVP architecture

- **Status:** accepted
- **Decision:** static React/TypeScript application plus a Node.js/TypeScript operator CLI

## Objective

Separate the domain from the external data and the interface so that the calculations are reproducible, testable and replaceable when the source changes.

## Layers

### 1. Domain data

Contains champions, items, patches, base values, purchase timelines, build states, effect rules, and publication metadata. It does not know HTTP, scraping, filesystem, or visual components.

### 2. Ingestion and validation

Converts external datasets to a canonical format, validates identifiers, patch, context, types and ranges, and preserves provenance. An invalid import should not reach public view.

### 3. Calculations

Exposes pure operations for:

- gold efficiency of an item;
- marginal and cumulative efficiency of a purchase timeline;
- cost and aggregate statistics;
- champion stat profiles;
- deterministic effects, mechanical fit, and patch replay.

### 4. Application and composition

Use cases orchestrate domain ports and return normalized results, warnings and provenance. The composition root wires repositories, calculators and adapters once; public queries and operator commands use separate boundaries.

### 5. Presentation

A React SPA provides the Spanish-first guided constructor, catalog, details, and active-versus-previous replay. It does not recalculate business rules independently.

### 6. Operator tooling

A manually invoked Node.js/TypeScript CLI collects permitted source material, builds private candidates, validates complete snapshots, records approval, and publishes immutable files. It is not part of the public browser bundle.

## Data flow

```text
Permitted source or private versioned fixture
        ↓
Operator CLI adapter
        ↓
Private candidate + validation + provenance
        ↓
Explicit approval
        ↓
Content-hashed published patch snapshot
        ↓
Static manifest + deterministic browser calculations
        ↓
Guided UI
```
## Important contracts

- An `Item` must declare the patch or set of patches to which it applies.
- An efficiency result must indicate whether it is complete or partial.
- A purchase timeline must identify patch, champion, role, level, events, and rule versions.
- Published snapshots are immutable and imported data never overwrites history.
- The browser reads only published snapshots and never calls gameplay-data sources.

## Technical shape

- one npm package;
- React, TypeScript, Vite, and client routing;
- lean Feature-Sliced Design for presentation;
- pure shared domain and application modules;
- Zod runtime schemas;
- reducer-based browser state with versioned URL and local-storage adapters;
- immutable JSON snapshots and a small active/previous publication manifest;
- CSS Modules and global tokens;
- Vitest, React Testing Library, and Playwright;
- Vercel previews and production deployment from validated `main`.

The MVP has no public API server, runtime database, account service, or server-side build storage.

The checked-in public manifest may be `blocked` when no complete verified snapshot exists. In that state the SPA fails closed and does not import development fixtures or legacy catalogs. Operator publication writes content-addressed files and rotates the manifest only after validation and approval.

## Expected evolution

1. Replace the invalid legacy catalog with verified active and previous snapshots.
2. Implement the pure timeline, profile, economy, effects, and replay domain.
3. Implement the guided static application and operator CLI.
4. Reconsider a backend only if accounts, shared server-side data, or multi-operator workflows become accepted requirements.
5. Treat OCR, 5v5 analysis, and recommendations as separate future efforts.

The architecture does not assume that a global Wild Rift public API exists. Data adapters are interchangeable and are not part of the domain.
