# ADR 0001: Deterministic MVP and provenance data

- **Status:** amended by ADR 0002
- **Date:** 2026-09-19

## Context

Wild Rift does not offer, according to the information available for this project, a global public API that guarantees match histories and statistics for all markets. Alternative sources may vary in coverage, license, update frequency and accuracy. At the same time, the product needs to be useful before solving a fully automated ingestion.

## Decision

The first product will be a deterministic MVP based on versioned datasets, fixtures and snapshots with explicit provenance. Gold efficiency and rankings will be calculated with proprietary and reproducible logic. The app will display patch, date, source, coverage, and sample size next to each result.

External sources are integrated using isolated private-candidate adapters. Riot first-party evidence leads field verification. The League Wiki Wild Rift module and versioned Wild Rift Gold Efficiency datasets may seed private candidates; uncleared China-server statistics and statsWR-style extraction are excluded from public publication. Every imported field retains source URL, retrieval time, patch mapping, adapter version, artifact hash or permitted reference, verification evidence, and status. Historical published data is preserved as immutable snapshots and is not silently overwritten.

The MVP will not include chat, overlay, continuous screen reading or automation within Wild Rift.

## Alternatives considered

### Wait for an official global API

It does not allow the product to be delivered now and does not offer a reliable availability date.

### Relying on third-party scraping startup

It speeds up data appearance, but introduces risks of usage conditions, frequent breakages, unknown coverage, and difficulty reproducing historical records.

### Use an LLM to calculate rankings

It is not suitable for deterministic calculations and makes it difficult to explain or reproduce the result.

### Create a real-time overlay from scratch

It has higher technical, operational and compliance risk, in addition to requiring a reliable source of live status.

## Consequences

### Positive

- The kernel can be tested without a network.
- The results are auditable.
- You can change the font without rewriting the domain.
- The MVP can start with small and explicit coverage.

### Negatives

- Initial coverage will be limited.
- There will be periodic updating work.
- Metrics will not be equivalent to official data if the source is not.
- Some recommendations should show uncertainty.

## Revision

Review this decision if an official or licensed source appears with sufficient coverage, stability, and redistribution conditions compatible with the product.