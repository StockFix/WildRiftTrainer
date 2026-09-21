# SDD-02: Data Pipeline and Import

- **Status:** accepted for Spec 002
- **Goal:** convert heterogeneous sources into reliable snapshots without losing provenance.

## Principles

1. Pulling is not the same as publishing.
2. Normalizing is not equivalent to verifying.
3. Verifying is not equivalent to approving.
4. Historical data is preserved.
5. An unofficial source is labeled as unofficial.

## Source-specific adapters

The accepted adapters are defined in `11-source-adapters-and-patch-data.md`: first-party roster and patch evidence, manually verified champion fields, and versioned Wild Rift Gold Efficiency candidate data. Public meta-statistics ingestion is deferred.

Adapters produce typed private candidates and preserve permitted raw artifacts or references, source metadata, mapping decisions and adapter versions.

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

One guided manual command creates or resumes the candidate, produces human and machine reports, and offers audited approval only when core coverage is complete and no blocking error remains.

### Publication

Only approved complete snapshots go to the static public manifest. Publication atomically rotates active, previous, and archived pointers.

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