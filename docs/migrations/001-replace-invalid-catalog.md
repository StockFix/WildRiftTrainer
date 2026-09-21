# Migration 001: Replace the Invalid Legacy Catalog

- **Status:** accepted; not implemented
- **Reason:** `data/catalog.json` is not a Wild Rift catalog
- **Target:** verified immutable active and previous patch snapshots

## Problem

The legacy generator imported CommunityDragon's PC League `champion-summary.json`. The resulting 241 champion records decompose into 173 ordinary PC/client records and 68 `Jade_*` mode variants. PC release versions and IDs cannot establish Wild Rift patch identity.

The same prototype hotlinks CommunityDragon and third-party item assets without the accepted official-asset review and manifest. Its displayed item data and precomputed efficiency values have not passed the field-verification and recomputation workflow.

The legacy catalog must never be relabelled or filtered in place and published as trusted Wild Rift data.

## Migration principles

- Preserve the old file only as historical evidence until replacement validation is complete.
- Build new snapshots from canonical IDs and reviewed source mappings.
- Do not infer Wild Rift membership from PC IDs, names, or asset paths.
- Do not silently preserve an old value when its patch or source meaning is uncertain.
- Switch public pointers atomically only after the replacement passes all gates.

## Steps

### 1. Quarantine the legacy dataset

- Calculate and record the current catalog hash and record counts.
- Mark the legacy file and UI as non-publishable.
- Prevent deployment checks from accepting `241` as a valid Wild Rift roster count.
- Retain a focused fixture proving that Jade and PC-only records are rejected.

### 2. Establish canonical identities

- Capture the official Wild Rift roster and retrieval metadata.
- Require exactly one canonical record for every captured official roster entry.
- Namespace Riot web slug, regional publisher ID, Wiki name, item-source ID, and any legacy ID.
- Review punctuation and alias mappings explicitly.
- Reject placeholders, `Jade_*` aliases, recursive skin/splash/chroma records, duplicates, and all records absent from the captured allowlist.

The research snapshot contained 141 official roster entries. The migration validates set equality against the official roster captured for the target patch rather than hard-coding 141 forever.

### 3. Build verified champion candidates

- Seed private stat candidates from one pinned Wiki revision.
- Verify roster, roles, resource type, core base stats, growth formulas, range, movement, and supported forms against first-party evidence.
- Exclude every unverified field and report its coverage gap.
- Block publication until Spec 002 core champion-profile coverage is complete.

### 4. Build verified item and economy candidates

- Pin the Wild Rift Gold Efficiency repository revision and retain its MIT notice.
- Verify item membership, costs, explicit stats, recipes, boot paths, enchantments, duplicate rules, and incompatibilities against first-party patch evidence.
- Derive each gold-per-point value independently and document unpriced stats.
- Recompute standalone item reference values and classify every mismatch.
- Never copy third-party images through the data licence.

### 5. Replace assets

- Build a manifest only from reviewed official Riot assets allowed by the current noncommercial policy.
- Store canonical entity mapping, source URL, retrieval date, hash, and policy version.
- Use a neutral placeholder when no approved asset exists.
- Remove runtime CommunityDragon and WildRiftFire hotlinks.

### 6. Produce complete patch snapshots

- Generate one immutable content-hashed JSON snapshot for the active patch.
- Generate or verify the immediately previous snapshot needed for replay.
- Validate both with the same Zod schemas and domain contracts.
- Create a publication manifest that references active and previous hashes.

### 7. Replace the legacy frontend boundary

- Make the React application load the publication manifest rather than `data/catalog.json`.
- Remove hard-coded champion and item counts.
- Remove code paths that treat imported efficiency strings as authoritative calculations.
- Ensure all visible gameplay results expose compact patch, source, date, and version provenance.

### 8. Cut over atomically

- Run schema, mapping, coverage, domain, UI, and end-to-end validation.
- Review the machine and human reports.
- Record audited approval.
- Deploy the application and replacement manifest together.
- Verify direct routes, active and previous snapshot loads, builder calculations, placeholders, and source details.

## Blocking gates

- official roster set mismatch;
- unknown or duplicate canonical IDs;
- any Jade, placeholder, PC-only, or skin record admitted as a champion;
- incomplete core champion-profile coverage;
- incomplete item, recipe, boot, restriction, or cost coverage;
- mixed patches or unreviewed patch mapping;
- unverified source/reuse basis;
- unexplained recomputation mismatch;
- public runtime dependency on external gameplay-data sources;
- manifest references a missing or unapproved snapshot.

## Rollback

Cutover failure restores the previous approved application commit and publication manifest. The failed replacement remains a private or withdrawn candidate with diagnostics. Rollback must not reclassify the legacy 241-record file as valid gameplay data.

## Completion criteria

- The public app contains exactly the captured official Wild Rift roster set.
- Active and previous snapshots pass all Spec 002 core gates.
- Jade and PC-only regression fixtures are rejected.
- Every public field and asset has accepted provenance.
- No UI or documentation describes the legacy catalog as a Wild Rift MVP.
- `data/catalog.json` is removed from public runtime use.
