# SDD-00: System Context and Boundaries

- **Status:** accepted for Spec 002
- **Objective:** define what problem the system solves and where its responsibility ends.

## Actors

### Anonymous player

Create, inspect, save, share, and replay a legal purchase timeline without creating an account.

### Data Operator

Load datasets, check for errors, approve snapshots, and mark sources or data as obsolete.

### Maintainer

Update rules, base values, adapters and documentation. You should not edit published data directly.

### External source

Provider of static or statistical data. It can be official, licensed, community, manual or not available for automation. The system must distinguish the type.

## Boundaries

Inside the system:

- static champion and item data;
- efficiency calculations;
- champion stat profiles and purchase-timeline replay;
- deterministic effect outputs and mechanical-fit explanations;
- validated import;

Outside the system:

- authentication on Riot accounts;
- reading private traffic or reverse engineering of services;
- automation of actions within Wild Rift;
- real-time overlay in the MVP;
- promises of accuracy or prediction of victories;
- automatic resolution of disputes from one source;
- public meta statistics, rankings, recommendations, runes, OCR, and 5v5 analysis.

## Separate contexts

1. **Catalog**: champions, items, patches and tags.
2. **Economy**: base values and explicit-stat efficiency.
3. **Construction**: purchase events, checkpoints, inventory, and build states.
4. **Evaluation**: champion profiles, effects, and mechanical-fit explanations.
5. **Publishing**: approved immutable snapshots visible to the player.

No context should assume that another context's metric is official or complete.

## MVP main flow

```text
Select champion, role, and level under active patch
        ↓
Add a legal purchase or state checkpoint
        ↓
Inspect cost, stats, efficiency, effects, and fit
        ↓
Repeat for every desired build prefix
        ↓
Review and optionally replay against previous patch
        ↓
Save locally or share a versioned URL
```
## Failure flows

- If a source becomes unavailable, retain already published snapshots and block new imports.
- If a patch is incomplete, keep it `inProgress` and continue serving the active patch.
- If a metric is partial, show which component is missing.
- If replay cannot reproduce an event, mark that event incompatible and never substitute it.

## Exit criteria

- All actors and boundaries have a unique definition.
- The system can work with local fixtures.
- A published data never lacks a patch and source.
- The MVP does not depend on an API whose existence is not confirmed.