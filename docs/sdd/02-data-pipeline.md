# SDD-02: Data Pipeline and Import

- **Status:** proposed
- **Goal:** convert heterogeneous sources into reliable snapshots without losing provenance.

## Principles

1. Pulling is not the same as publishing.
2. Normalizing is not equivalent to verifying.
3. Verifying is not equivalent to approving.
4. Historical data is preserved.
5. An unofficial source is labeled as unofficial.

## Source-specific adapters

The initial adapters are defined in `11-source-adapters-and-patch-data.md`:

- statsWR-style role-specific champion statistics from the Tencent Wild Rift statistics page;
- versioned item, stat-price and precomputed reference data from Wild Rift Gold Efficiency.

Both adapters produce the same canonical import envelope and preserve raw artifacts, source metadata, mapping decisions and adapter versions.

## Stages

### Discovery

Register source, URL, method, version, date, coverage, language, region, license or known conditions and responsible for the import.

### Extraction

Obtain the material into an immutable raw artifact. Save hash, size, date and response sufficient to reproduce or explain the process.

### Normalization

Convert IDs, names, roles, items, champions, numbers and percentages to the canonical schema. Ambiguous mappings must produce error or manual review.

### Structural validation

Check required fields, types, ranges, patch compatibility, known IDs, non-negative values, and build relationships.

### Semantic validation

Check that the object exists in the patch, that wins does not exceed games, that the cost is plausible and that contexts are not mixed.

### Statistical validation

Detect small samples, duplicates, anomalous changes, win rates out of range, and jumps that require review. This alone does not decide whether a piece of information is false.

### Review and approval

An operator views a report of errors and warnings, compares changes with the previous snapshot, and approves or rejects. All approval is audited.

### Publication

Only approved snapshots go to public queries. The publication is transactional: either the entire validated set appears or it does not appear.

## Import contract

The canonical format must accept:

- `datasetId`;
- `patchId`;
- `sourceId`;
- `capturedAt`;
- `region`;
- `rank`;
- `role`;
- champion, build, item or stat records;
- adapter version;
- hash of the original content.

## Idempotence

An import with the same hash, source, patch, and context does not create duplicates. If it partially matches but changes metadata, it enters as a revision.

## Rejections

An import is rejected if:

- contains unknown IDs without approved mapping;
- mix patches;
- cannot demonstrate the statistical context;
- contains impossible numbers;
- does not identify source or date;
- attempts to overwrite a published snapshot.

## Observability

Each run produces:

- start and end;
- rows read, accepted, warned and rejected;
- errors grouped by type;
- input hash;
- adapter version and rules;
- user or process that approved.

## Exit criteria

- An invalid import cannot reach the public interface.
- It is possible to explain why each metric was published.
- Repeating a valid import does not duplicate data.
- The system retains the raw artifact or a sufficient reference according to the retention policy.