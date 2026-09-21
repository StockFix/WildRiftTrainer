# SDD-12: Application Services and Composition

- **Status:** accepted for Spec 002
- **Objective:** define the application-level use cases and dependency boundaries needed to implement the deterministic MVP without coupling domain logic to HTTP, persistence or a specific frontend framework.

## Scope

This SDD connects the domain contracts in SDD-01 through SDD-04, plus the mechanical-fit subset of SDD-10, with the static application contracts in SDD-08. Rankings in SDD-05 remain deferred. It does not select a programming language, framework or database; ADR 0002 records the chosen technical shape.

## Application use cases

### Public queries

- `ListPatches`: list published patches and their availability status.
- `GetCatalog`: return champions or items for one patch, with localized labels and provenance.
- `GetItemDetails`: return item stats, effects, components, raw efficiency and limitations.
- `ReplayTimeline`: validate ordered events and derive every build state, cost, stats, efficiency, effects, fit and warnings.
- `GetChampionProfile`: return same-role, same-level median and percentile results with coverage.
- `ReplayPreviousPatch`: replay canonical timeline inputs under the previous snapshot and return metric deltas and incompatibilities.
- `SerializeTimeline` and `RestoreTimeline`: produce and validate versioned anonymous share payloads.

### Operator commands

- `ValidateImport`: validate a candidate dataset without publishing it.
- `ApproveImport`: record an explicit approval for a validated candidate.
- `PublishSnapshot`: atomically make an approved snapshot available to public queries.
- `MarkSnapshotStale`: remove a snapshot from default queries without deleting history.
- `RecalculateDerivedMetrics`: rebuild derived results from immutable inputs and a named rules version.

## Ports

Application services depend on ports, not concrete adapters:

- `PatchCatalog`;
- `ChampionCatalog`;
- `ItemCatalog`;
- `PublishedSnapshotReader`;
- `CandidateWorkspace`;
- `SourceRepository`;
- `CalculationEngine`;
- `TimelineEngine`;
- `ChampionProfileEngine`;
- `PublicationTransaction`;
- `Clock` and `IdGenerator`.

MVP adapters use immutable files and browser storage. The application layer must not read environment variables, open files, issue HTTP requests or construct vendor clients.

## Request and result rules

Every use case receives a typed request containing explicit patch and context where applicable. It returns a typed result containing:

- normalized applied parameters;
- domain result;
- warnings and missing inputs;
- provenance references;
- pagination metadata for collections;
- a stable operation or calculation version.

Invalid requests return typed domain errors. Presentation adapters translate these errors into API or UI responses; they must not duplicate business rules.

## Composition root

One composition root creates configuration, repositories, engines and use cases. It is responsible for:

1. loading and validating configuration;
2. constructing infrastructure adapters;
3. wiring ports to adapters;
4. exposing presentation handlers;
5. exposing administrative handlers separately from public handlers.

Imports, network calls and server startup must not occur during module import.

## Consistency rules

- Public query services read only published snapshots.
- Operator commands may read draft and validation reports but cannot mutate published history.
- Calculations use the patch and rules version in the request; no implicit current patch is allowed.
- A source failure returns an operational error and leaves the last published snapshot readable.
- Recalculation creates a new derived result version; it does not edit historical results.

## Acceptance criteria

- Domain tests can run without a database, HTTP server or external source.
- Public queries cannot access unapproved imports through the application ports.
- Every calculation result identifies its patch and calculation version.
- Administrative operations have separate authorization and audit boundaries.
- A replacement persistence adapter can be tested using the same application contract tests.
