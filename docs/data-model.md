# MVP data model

- **Status:** accepted

## Patch

Represents a version of the game.

- `id`: canonical identifier, for example `7.1`.
- `displayName`: display name.
- `releasedAt`: release date if known.
- `status`: `inProgress`, `active`, `previous`, `archived` or `withdrawn`.
- `snapshotId`: immutable published snapshot.
- `rulesVersion`: inventory and calculation rule set.

## Champion

- `id`: internal stable identifier.
- `name`: visible name.
- `roles`: supported roles.
- `resourceType`: mana, energy, none or another explicit type.
- `baseStats`: verified innate values.
- `growthRules`: patch-specific level formulas.
- `forms`: explicit alternate states.
- `patchId`: patch the static data.

## Item

- `id`: internal stable identifier.
- `name`: visible name.
- `cost`: total cost.
- `stats`: explicit statistics.
- `passives`: declared passives.
- `actives`: declared actives.
- `buildsFrom`: components.
- `buildsInto`: final items.
- `tags`: penetration, healing, resistance, critical, etc.
- `patchId`: patch the static data.

## GoldValueTable

- `id`: table identifier.
- `patchId`: patch.
- `stat`: valued statistics.
- `goldPerPoint`: base value.
- `source`: origin or justification.
- `complete`: indicates whether all relevant statistics have value.
- `derivation`: isolating component or non-circular formula.
- `confidence`: verified or unavailable.

## PurchaseTimeline

- `schemaVersion`: share-payload contract.
- `patchId`: active authoring patch.
- `championId`: canonical champion.
- `role`: approved role.
- `initialLevel`: level from 1 to 15.
- `events`: ordered purchases and state checkpoints.

## PurchaseEvent

- `itemId`: acquired or completed item.
- `consumedItemIds`: concrete components consumed by an atomic upgrade.
- `transactionCost`: gold spent at this event.

## StateCheckpoint

- `level`: optional new champion level.
- `gameMinute`: optional explicit time.
- `itemStacks`: explicit state keyed by item instance.
- `formId`: optional champion or item form.

## BuildState

- `inventory`: at most six item instances.
- `bootLine`: zero or one boot item and its current upgrade/enchantment state.
- `cumulativeSpend`: sum of purchase costs.
- `championState`: innate, nominal-delta and effective totals.
- `resultStatus`: complete, partial, unknown or invalid.

## StatisticSnapshot (deferred)

- `id`: capture identifier.
- `buildId`: observed build.
- `patchId`: patch.
- `region`: region.
- `rank`: rank or grouping.
- `role`: role.
- `games`: games.
- `wins`: wins.
- `winRate`: derived value, not independent manual input.
- `capturedAt`: capture date.
- `sourceId`: source.
- `validationStatus`: `pending`, `valid`, `rejected` or `stale`.

## Source

- `id`: identifier.
- `name`: name of the source.
- `url`: public reference when it exists.
- `method`: manual, dataset, API, scraping or OCR.
- `termsReviewedAt`: terms of use review date.
- `notes`: limitations and coverage.

## PublicationManifest

- `status`: `published` or `blocked`. A blocked manifest is valid operational state while no candidate is approved.
- `activePatchId`: current authoring patch, or `null` while publication is blocked.
- `previousPatchId`: optional replay patch.
- `snapshotHashes`: content-addressed public files.
- `approval`: non-sensitive actor, timestamp, report hash, warnings and reason.
- `publishedAt`: atomic publication time.
- `reason`: human-readable blocker when status is `blocked`.

## PatchUpdateRun

- `id`: operation identity.
- `patchId`: explicit requested patch.
- `status`: created, collecting, inProgress, readyForApproval, approved, published, failed, rejected or withdrawn.
- `artifacts`: permitted source references and hashes.
- `candidateHash`: current full-snapshot candidate.
- `validationReportHash`: human and machine report identity.

## Invariants

- `wins` cannot be greater than `games`.
- `games` must be greater than zero to publish a win rate.
- `winRate` is calculated as `wins / games * 100`.
- A snapshot must refer to a patch and a source.
- Every timeline event, champion, item and rule must belong to the authoring patch.
- Every replay resolves all inputs from one comparison snapshot and never mixes patches.
- Inventory never exceeds six slots and contains at most one boot line.
- Recipe completion consumes owned components atomically and cannot double-count cost or stats.
- Efficiency is not published as complete if the value of any included explicit statistic is missing.
- Missing effect or fit inputs produce partial or unknown contributions, not invented values.
- A published manifest references only approved immutable snapshots.
- Historical sources and snapshots are not deleted when a new patch is imported.
