# SDD-14: Operator Import and Data Quality Workflow

- **Status:** accepted for Spec 002
- **Objective:** define the human-controlled workflow that turns an external artifact into a public, auditable snapshot.

## Roles

- **Importer:** starts an import and reviews extraction diagnostics.
- **Reviewer:** examines mappings, warnings and source conditions.
- **Approver:** explicitly accepts a validated candidate for publication.
- **Maintainer:** owns adapters, rules and remediation; does not silently edit published data.

One deployment may assign these roles to one person, but the workflow remains explicit.

## State machine

```text
created → collecting → inProgress → readyForApproval → approved → published
                ↘ failed        ↘ rejected
published → withdrawn
```

A manually invoked guided command creates or resumes this lifecycle for one explicit patch. An incomplete candidate remains `inProgress` and cannot serve calculations. A published snapshot is immutable; a correction creates a new candidate with a reason and parent reference.

## Review checklist

Before approval, the operator verifies:

- source identity, retrieval time and conditions of use;
- artifact hash and adapter version;
- patch mapping and context fields;
- champion, item and role mappings;
- row counts and duplicate detection;
- invalid, missing and out-of-range values;
- sample-size and statistical warnings;
- comparison with the previous approved snapshot;
- recomputed gold-efficiency values where applicable;
- coverage gaps and known limitations.

The interface must distinguish blocking errors from non-blocking warnings. Warnings require an explicit acknowledgement when policy demands it.

Core roster, roles, champion-profile fields, item catalog, costs, recipes, restrictions, mappings, and public provenance must be complete before approval is offered.

## Approval record

An approval records candidate ID, reviewer or approver identity, timestamp, validation report hash, acknowledgement of warnings, publication target and decision reason. Credentials and raw sensitive payloads must never appear in the record or logs.

## Operational failure behavior

- Source unavailable: keep the last approved publication.
- Layout changed: fail closed and require adapter review.
- Ambiguous mapping: hold for manual mapping; do not guess.
- Patch unknown: allow inspection as a candidate but block patch-specific publication.
- Partial core coverage: retain `inProgress` and continue serving the active patch.
- Validation regression: reject the candidate and preserve the previous snapshot.

## Audit and reproducibility

Every import can be traced from public metric to derived result, snapshot, normalized record, raw artifact hash, source metadata and adapter version. A replay uses the preserved fixture or artifact reference and produces the same validation outcome, subject to explicitly versioned rules.

## Acceptance criteria

- No candidate reaches public queries without explicit approval and atomic publication.
- Re-running the same patch resumes by artifact and candidate hashes.
- An operator can see why each row was accepted, warned or rejected.
- Ambiguous mappings cannot be silently published.
- A source failure leaves public data available.
- The workflow is executable offline with versioned fixtures.
