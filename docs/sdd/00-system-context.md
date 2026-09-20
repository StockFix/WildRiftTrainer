# SDD-00: System Context and Boundaries

- **Status:** proposed
- **Objective:** define what problem the system solves and where its responsibility ends.

## Actors

### Anonymous player

View data, filter builds, calculate a manual build and compare alternatives without creating an account.

### Data Operator

Load datasets, check for errors, approve snapshots, and mark sources or data as obsolete.

### Maintainer

Update rules, base values, adapters and documentation. You should not edit published data directly.

### External source

Provider of static or statistical data. It can be official, licensed, community, manual or not available for automation. The system must distinguish the type.

## Boundaries

Inside the system:

- static champion and item data;
- statistical snapshots per patch and context;
- efficiency calculations;
- explore and compare builds;
- validated import;
- analysis of catches in subsequent phases;
- explainable recommendations.

Outside the system:

- authentication on Riot accounts;
- reading private traffic or reverse engineering of services;
- automation of actions within Wild Rift;
- real-time overlay in the MVP;
- promises of accuracy or prediction of victories;
- automatic resolution of disputes from one source.

## Separate contexts

1. **Catalog**: champions, items, patches and tags.
2. **Statistics**: observed builds and game metrics.
3. **Economy**: base values and gold efficiency.
4. **Analysis**: captures, extraction and threats.
5. **Recommendation**: rules, alternatives and explanations.
6. **Publishing**: Approved snapshots visible to the player.

No context should assume that another context's metric is official or complete.

## MVP main flow

```text
Select patch and context
        ↓
Browse published builds and items
        ↓
Filter by sample and date
        ↓
Sort by an explicit metric
        ↓
Inspect provenance and limitations
        ↓
Compare or calculate a build
```
## Failure flows

- If there is no data for a filter, show empty status with context applied.
- If there is data but the sample is insufficient, show the data with a warning, do not hide it or use it in the recommended ranking.
- If a source becomes unavailable, retain already published snapshots and block new imports.
- If a patch is not validated, allow draft view only to operators.
- If a metric is partial, show which component is missing.

## Exit criteria

- All actors and boundaries have a unique definition.
- The system can work with local fixtures.
- A published data never lacks a patch and source.
- The MVP does not depend on an API whose existence is not confirmed.