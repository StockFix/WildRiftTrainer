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

## Artifact boundary

The build/packaging contract is defined in `scripts/packaging-contract.mjs` and has three independent output roots:

- `dist/` is the verified-snapshot application artifact. Its complete allowlist is `index.html`, `data/publication-manifest.json`, `assets/item-placeholder.svg`, and generated public `.js`/`.css` assets. It must not contain candidate identifiers or hashes, candidate records, operator snapshots, or demo-only modules.
- `dist-demo/` is the local candidate artifact. Its complete allowlist is `demo.html`, the blocked publication manifest, the local placeholder, and generated candidate `.js`/`.css` and image assets.
- `dist-pages/` is the separately deployed candidate preview. It uses the same constructor input as `dist-demo/`, renamed to `index.html`, with `/WildRiftTrainer/` as Vite base. Its allowlist is the index, exact blocked manifest, generated candidate `.js`/`.css`, and bundled cached images. It must not contain raw/operator files, validation reports, or snapshot payloads. This artifact is not a verified snapshot publication.

`npm run test:packaging` enumerates every file in all three roots, checks the allowlists and required entries, scans the verified application for candidate/demo markers, proves candidate identifiers occur only in candidate artifacts, validates that the Pages manifest is byte-for-byte the checked-in blocked manifest, and exercises public, local-demo, and Pages-base preview routes. The verified and candidate composition roots remain isolated and the Pages artifact is built once by the packaging test; CI uploads that exact output.

## Logical aggregates

### Dataset snapshot

A snapshot has an immutable identity, source, patch, capture time, context, content hash, adapter version and lifecycle status. Its records refer to the snapshot rather than being updated in place.

The identity contract is implemented once in `src/domain/snapshot-identity.ts` and reused by operator validation, publication restore, and browser/demo state validation. `snapshot-identity-v1` hashes the UTF-8 bytes of `canonical-json-utf8` using SHA-256. Canonical object keys use code-unit ordering; arrays retain order; JSON number, string, boolean and null semantics are retained. Only reserved identity declaration carriers (`patch.snapshotId`, top-level declaration aliases, and the optional `snapshotIdentity` descriptor) are removed before hashing; conflicting carriers and algorithm/version aliases are rejected. The digest therefore covers all snapshot calculation inputs, including patch/rules declarations, the exact complete candidate catalog and champion record, provenance, gold valuation values/statuses, frozen exclusions and relevant candidate metadata. Missing/unsupported values are unavailable rather than silently omitted. A loaded snapshot must match both its declared digest and the expected manifest digest; mismatches return typed `snapshot-integrity-mismatch`/`snapshot-integrity-unavailable` evidence and cannot enter calculation or publication. Domain comparison reads, mutations, prefix selection and option exploration repeat this validation so cached derived evidence cannot survive runtime tamper.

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

## Demo DraftComparison schema v4

The local candidate A/B lab uses an explicit, independent persistence boundary in `src/application/draft-comparison-persistence.ts`. Its discriminated payload is schema version `4`, mode `candidate-draft-comparison`, dataset `candidate-demo:patch-7.3:v2`, timeline model `purchase-position-level-v1`, and rules `candidate-completed-items-only-v2`. It carries the champion/role, a complete context descriptor, the `sha256`/`snapshot-identity-v1` descriptor, selected UI side, selected A/B prefixes, and each side's ordered canonical item IDs plus optional position-indexed passive checkpoints. It deliberately excludes derived projections/results, catalogs, gold maps, credentials, and other recomputable or unverified data.

Encoding uses sorted-key canonical JSON UTF-8 and base64url. The canonical JSON limit is 8,192 bytes and the encoded URL value limit is 12,000 characters. Decoding is strict: unknown or legacy versions/modes, malformed JSON/base64/UTF-8, unknown keys, missing or conflicting context carriers, invalid prefixes/checkpoints, duplicate or illegal IDs, non-finite values, oversized data, and mismatched identity descriptors are rejected. Restore revalidates the local candidate identity and context, then replays both timelines before projections are rebuilt; failures return typed `share-integrity-mismatch` or `restore-unavailable` and never replace the current comparison.

Autosave occurs only after accepted transactional A/B edits and selection changes. Writes are read back and compared byte-for-byte; failed storage is reported as unavailable, and rejected edits are not written. Invalid stored state is ignored/quarantined without mutating in-memory state. Share preparation reports a prepared URL separately from clipboard success and clears all input query parameters and fragments before adding the allowlisted `draft` parameter. A verified storage-origin restore may report saved state; URL-origin restore does not claim a storage write, and every encoded-link failure is surfaced. Context changes preserve the user-owned A/B timelines; clearing remains an explicit action.

## Acceptance criteria

- A failed import cannot replace the last valid publication.
- Repeating an import with the same hash is idempotent.
- A published result can identify every input snapshot and rules version.
- Historical data remains queryable after a later patch is published.
- Restore testing can rebuild public queries from a verified backup.
