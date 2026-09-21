# ADR 0002: Static Typed MVP and Verified Snapshot Publication

- **Status:** accepted
- **Date:** 2026-09-21
- **Supersedes:** ADR 0001 where it names statsWR as an initial source or leaves the MVP technology open

## Context

The accepted product is an interactive purchase-timeline constructor, not the earlier catalog and rankings proposal. It needs editable event state, runtime validation, deterministic calculations, anonymous share URLs, active-versus-previous patch replay, and a manually approved data-publication workflow.

The existing dependency-free prototype cannot safely support this interaction model. Its catalog is also invalid because it imported PC League and Jade records from CommunityDragon.

A public backend could centralize data and builds, but the MVP has no accounts, server-side saves, live statistics, or multi-operator workflow. Adding a database and API would create operational and security work without satisfying an accepted requirement.

## Decision

Build the MVP as:

- one npm package;
- React, TypeScript, and Vite for a static SPA;
- a pure shared domain and application core;
- lean Feature-Sliced Design for presentation;
- Zod runtime contracts;
- a Node.js/TypeScript operator CLI;
- immutable content-hashed JSON snapshots;
- one versioned publication manifest identifying active and previous patches;
- local storage and versioned URLs for anonymous build persistence;
- Vercel static previews and production deployment from validated `main`.

The public application has no runtime database or gameplay-data API. It never requests third-party gameplay data. The operator CLI is the only ingestion boundary.

Source candidates are private. A field becomes public only after source-basis review and manual verification. Riot first-party material leads verification; community datasets may seed candidates but are not unquestioned authorities. The complete policy lives in the source register.

## Alternatives considered

### Keep vanilla JavaScript

It avoids migration cost but makes the guided workflow, event reducer, schema contracts, responsive states, and shared CLI/domain logic harder to maintain safely.

### Add a public API and relational database

It supports future accounts and multi-operator workflows but adds deployment, authorization, backup, migration, and availability requirements that the MVP does not need.

### Use Next.js or serverless calculations

It provides server rendering and server functions, but calculations and published data are deterministic and small enough for the browser. Vite produces a simpler replaceable static artifact.

### Use a monorepo

It could isolate web, domain, CLI, and data packages, but one team and one deployable package do not justify workspace overhead yet.

### Continue using CommunityDragon and runtime CDN links

The current endpoint is PC League data, not a Wild Rift roster. Runtime third-party dependency also conflicts with snapshot reproducibility and the accepted source policy.

## Consequences

### Positive

- Calculations and validation are shared without a public server.
- Static deployment is inexpensive and replaceable.
- Content-hashed snapshots are reproducible and cacheable.
- Candidate data cannot leak through public runtime queries.
- Active/previous patch replay requires only two lazily loaded files.
- A future backend can implement existing ports if accepted requirements justify it.

### Negative

- The legacy frontend must be replaced rather than incrementally trusted.
- The operator workspace and backups remain an explicit local operational responsibility.
- Cross-device saved builds and multi-user approval are unavailable.
- Static deployment must atomically coordinate application and manifest changes.
- Vercel free-plan suitability must be rechecked before production.

## Revisit when

- accounts or cross-device persistence become accepted;
- multiple operators need concurrent remote approval;
- public licensed statistics require server-side queries;
- snapshot size or browser calculations exceed measured budgets;
- monetization changes the legal or hosting basis.
