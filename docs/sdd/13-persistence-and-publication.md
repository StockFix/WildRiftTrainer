# SDD-13: Persistence and Atomic Publication

- **Status:** accepted for Spec 002
- **Objective:** define how patch data, imports, derived metrics and publication state are stored without losing historical reproducibility.

## Storage responsibilities

Persistence must support four separate concerns:

1. **Catalog data:** patch-versioned champions, items, effects and mappings.
2. **Observed snapshots:** immutable statistics and their provenance.
3. **Import workflow:** raw artifacts, normalized candidates, validation reports and approvals.
4. **Derived data:** reproducible calculations tied to snapshot and rule versions; the browser need not persist recalculable timeline results.

The MVP uses content-hashed JSON files for public snapshots, a versioned publication manifest, and a private ignored operator workspace for candidates and permitted raw artifacts. No runtime database is used.

## Logical aggregates

### Dataset snapshot

A snapshot has an immutable identity, source, patch, capture time, context, content hash, adapter version and lifecycle status. Its records refer to the snapshot rather than being updated in place.

### Import run

An import run records start and end time, input artifact metadata, adapter version, rows read, accepted, warned and rejected, validation errors, warnings and the actor or process that initiated it.

### Publication

A publication manifest points to complete approved active and previous snapshots. It includes content hashes, publication timestamp, non-sensitive approver identity, validation report hash, warning summary, reason, and previous manifest reference.

### Derived result

A derived result stores input snapshot identifiers, calculation or ranking algorithm version, normalized parameters, generated timestamp and result payload or reproducible references. Historical results remain addressable.

## Required constraints

- Snapshot IDs and content hashes are unique.
- A published snapshot must reference an approved validation report.
- A public query cannot select draft, invalid, rejected or superseded records.
- A snapshot cannot mix patches or incompatible statistical contexts.
- Wins cannot exceed games and derived win rate is not independently writable.
- Deleting a source must not delete historical snapshots; source retirement is represented by status.
- A publication must contain a complete compatible set or be rejected.

## Atomic publication

Publication is a transaction:

1. serialize publication for the target patch set;
2. re-check candidate approval and input hashes;
3. write active, previous, and archived pointers into one manifest;
4. commit and deploy the complete static artifact atomically;
5. invalidate only derived caches that depend on replaced inputs;
6. record an audit event.

If any step fails, the previous publication remains active and publicly readable.

## Concurrency and idempotence

The same source, patch, context and content hash is idempotent. Concurrent imports may coexist as candidates, but only one explicit publication can become active for a target at a time. A retry must not duplicate records or audit approvals.

## Retention and backup

Retain published snapshots, validation reports, manifests and provenance references for historical reproduction. Raw artifacts follow the retention policy in SDD-09 and must be encrypted or access-controlled when they contain sensitive material. Backups must cover the active publication pointer and all inputs required to restore it.

## Read models and caching

Public read files may be denormalized for search. Their filenames include content hashes and may be cached as immutable. The small publication manifest is revalidated and identifies active and previous snapshots. A cache miss never changes domain results.

## Acceptance criteria

- A failed import cannot replace the last valid publication.
- Repeating an import with the same hash is idempotent.
- A published result can identify every input snapshot and rules version.
- Historical data remains queryable after a later patch is published.
- Restore testing can rebuild public queries from a verified backup.
