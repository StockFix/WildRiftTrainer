# Initial architecture

## Objective

Separate the domain from the external data and the interface so that the calculations are reproducible, testable and replaceable when the source changes.

## Layers

### 1. Domain data

Contains champions, items, patches, base values, builds and statistical snapshots. Doesn't know HTTP, scraping or visual components.

### 2. Ingestion and validation

Converts external datasets to a canonical format, validates identifiers, patch, context, types and ranges, and preserves provenance. An invalid import should not reach public view.

### 3. Calculations

Exposes pure operations for:

- gold efficiency of an item;
- added efficiency of a build;
- cost and aggregate statistics;
- rankings with filters and minimum sample size;
- future tactical rules.

### 4. Application

Orchestrate queries and commands: explore, compare, calculate and publish validated snapshots.

### 5. Application and composition

Use cases orchestrate domain ports and return normalized results, warnings and provenance. The composition root wires repositories, calculators and adapters once; public queries and operator commands use separate boundaries.

### 6. Presentation

Shows tables, cards, filters, comparators and explanations. It does not recalculate business rules independently.

## Data flow

```text
External source or versioned fixture
        ↓
Ingestion adapter
        ↓
Validation + normalization + provenance
        ↓
Patch data snapshot
        ↓
Deterministic calculations
        ↓
UI queries
```
## Important contracts

- An `Item` must declare the patch or set of patches to which it applies.
- A `StatisticSnapshot` must declare source, capture date, region, range, role, sample size and build.
- An efficiency result must indicate whether it is complete or partial.
- A ranking must include the applied ordering policy.
- Imported data should not overwrite previous snapshots.

## Expected evolution

1. MVP with fixtures and versioned files.
2. Structured persistence and import panel.
3. Adapters from verified external sources.
4. Assisted OCR with human confirmation.
5. Rule-based contextual recommender.

The architecture does not assume that a global Wild Rift public API exists. Data adapters are interchangeable and are not part of the domain.