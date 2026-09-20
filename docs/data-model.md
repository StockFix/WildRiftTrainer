# Initial data model

## Patch

Represents a version of the game.

- `id`: canonical identifier, for example `7.1`.
- `displayName`: display name.
- `releasedAt`: release date if known.
- `status`: `draft`, `active` or `archived`.

## Champion

- `id`: internal stable identifier.
- `name`: visible name.
- `roles`: supported roles.
- `tags`: damage, usefulness and condition tags.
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

## Build

- `id`: build identifier.
- `championId`: champion.
- `role`: role.
- `items`: ordered list of objects.
- `patchId`: patch.
- `sourceId`: source of the observation.

## StatisticSnapshot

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

## Invariants

- `wins` cannot be greater than `games`.
- `games` must be greater than zero to publish a win rate.
- `winRate` is calculated as `wins / games * 100`.
- A snapshot must refer to a patch and a source.
- A published build cannot contain an object that does not exist in the same patch.
- Efficiency is not published as complete if the value of any included explicit statistic is missing.
- Historical sources and snapshots are not deleted when a new patch is imported.