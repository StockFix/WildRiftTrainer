# SDD-01: Domain, entities and versioning

- **Status:** proposed
- **Objective:** to establish the conceptual model and the invariants that should not break any implementation.

## Identity and location

Each gameplay entity has an internal stable ID and separate localized names. Changing a translation does not create a new object. If a source uses another ID, the adapter maintains a versioned mapping.

## Entities

### Patch

It represents a state of the rules of the game. It has ID, display name, dates, status and notes. Two snapshots of different patches are not interchangeable.

### Champion

Represents a champion on a patch. Its role, damage, and utility tags are versioned data, not universal attributes.

### Item

Represents a purchasable object or component. Includes cost, explicit, passive, active statistics, tags, components and resulting objects.

### Build

It is a sequence of objects associated with champion, role, patch and source. The order is semantic: first, second and subsequent objects can have different statistics.

### StatisticSnapshot

It is a measurement captured at a specific time and context. Includes games, wins, pick rate where applicable, derived win rate, sample, region, rank, role, date and source.

### Source

Describes where a piece of data comes from, how it was obtained, what coverage it has, and when its conditions of use were revised.

### GoldValueTable

Maps an explicit stat to a base gold value in a patch. The table also documents whether the value is direct, derived, or provisional.

### DerivedMetric

Result calculated from versioned entities. It is never edited manually and is recalculated when inputs change.

### SynergyRule

A versioned rule that describes champion fit, item interaction, stat conversion, counter coverage or redundancy. It contains conditions, inputs, contribution, confidence, source, exclusions and tests.

### ThreatTag

A confirmed or manually supplied property of a team composition, such as heavy healing, magic burst, frontline tanks or crowd control. A missing threat tag is unknown, not absent.

## Invariants

- `wins > games`.
- A published win rate requires `games > 0`.
- `winRate = wins / games * 100` cannot exist and is rounded only when presenting.
- Build, champion, items and snapshot must be compatible with the same patch.
- A repeated object must be rejected if the game rules do not allow it.
- A complete calculation must have value for each explicit statistic included.
- Unquantified passives do not enter efficiency silently.
- Published snapshots are immutable.
- Reimporting the same dataset must be idempotent.

## Publication statuses

```text
draft → validated → approved → published
   ↘ invalid        ↘ rejected
published → stale
```
`stale` means that the data should not be the default for new queries, but retains historical value.

## Versioning

- Static data is versioned by patch.
- Statistics datasets are identified by content hash and capture metadata.
- Recommender rules have a standalone version.
- A data correction creates a new snapshot with reason and author; it does not silently modify the previous one.

## Exit criteria

- The model does not need provider names in the main domain.
- Incomplete data can be represented without using invented values.
- Patch compatibility is validated before calculating or publishing.
- A historical record can be reproduced with its inputs and rules version.