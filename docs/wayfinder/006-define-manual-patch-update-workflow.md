# Define the Manual Patch Update Workflow

- **Parent:** [Define the Individual Build Constructor MVP](./mvp-build-constructor-map.md)
- **Label:** `wayfinder:grilling`
- **Status:** closed
- **Assignee:** Ivan
- **Blocked by:** [Establish the Canonical Champion Roster and Stat Sources](./001-establish-canonical-champion-data.md), [Choose a Publishable MVP Source Strategy](./010-choose-publishable-source-strategy.md), [Define Item Value, Stateful Effects, and Champion Fit](./005-define-item-value-and-fit.md)
- **Blocks:** [Choose the MVP Technical Shape](./008-choose-mvp-technical-shape.md)

## Question

What exact operator command, source artifacts, validation report, human review, approval record, failure behavior, rollback, and publication criteria should turn a manually requested game patch into a new immutable application snapshot?

## Resolution comment

The MVP exposes one manually invoked, guided operation with the semantic contract:

```text
update-patch <canonicalPatchId> [officialPatchNotesUrl]
```

The implementation-specific command name is selected later. The canonical patch ID is mandatory; the operation never silently guesses the latest patch.

### End-to-end flow

1. Create or resume an update run for the explicit patch.
2. Capture permitted source artifacts, revisions, URLs, retrieval times, sizes, and hashes.
3. Clone the previous approved snapshot into a private candidate.
4. Apply reviewed official deltas and verified source fields.
5. Rebuild a complete, standalone patch snapshot.
6. Normalize IDs, roles, stats, items, recipes, restrictions, assets, and rule references.
7. Run structural, semantic, coverage, formula, mapping, regression, and reproducibility validation.
8. Produce human-readable and machine-readable reports.
9. Present blocking errors and warnings inside the same guided operation.
10. If no blocking errors remain, request explicit human approval.
11. Publish atomically after approval and verify the resulting active read model.

The command performs the whole workflow, but publication is never automatic.

### Candidate lifecycle

```text
created → collecting → inProgress → readyForApproval → approved → published
                ↘ failed        ↘ rejected
published → withdrawn
```

`inProgress` means the candidate is incomplete. Operators can inspect it and public users may see that a patch update is underway, but it cannot serve calculations. The last approved patch remains active.

Running the command again with the same patch resumes the candidate. Artifacts with unchanged hashes are reused. Changed inputs or verification decisions create a new candidate revision rather than overwriting prior evidence.

### Source lag and complete snapshots

Community sources do not need to be ready on release day. The operation may carry verified fields forward from the previous snapshot, apply official patch deltas, and flag every carried, changed, missing, or unverified field for review.

Every published patch is complete and independently queryable. Runtime queries never reconstruct it by chaining historical deltas.

### Minimum publication coverage

Activation requires complete, verified core coverage for:

- patch identity and dates;
- canonical roster and approved roles;
- principal base stats and growth rules used by champion profiles;
- purchasable item catalog;
- costs, explicit stats, recipes, boot paths, slot rules, duplicate limits, and incompatibilities;
- gold-value inputs required by the published core calculations;
- canonical mappings and public provenance.

Secondary passive, active, and fit rules may remain unknown when the result contract exposes that state. An absent approved icon is a non-blocking warning and uses a neutral placeholder.

### Validation report

The report contains run and candidate IDs, source metadata and hashes, adapter and rule versions, record counts, coverage by entity and field, carried-forward values, additions, removals, mappings, previous-patch diffs, formula recomputation, reference mismatches, test results, blocking errors, warnings, and excluded fields.

Blocking errors include ambiguous identities, incompatible patches, incomplete core coverage, impossible values, invalid recipes, failed required calculations, or an unreviewed source basis.

### Approval

One person may perform importer, reviewer, and approver roles, but each action remains explicit. Approval records actor identity, timestamp, patch, candidate hash, report hash, acknowledged warnings, decision reason, and publication target. Blocking errors remove the approval option.

### Atomic publication and patch rotation

Publication atomically changes pointers:

1. the approved candidate becomes the active patch;
2. the former active patch becomes the previous comparison patch;
3. older snapshots become archived but remain immutable and addressable for audit.

If publication or post-publication verification fails, all public queries continue using the prior pointer set.

### Failure and rollback

Source failures, layout changes, ambiguous mappings, and validation errors fail closed. The operation retains permitted artifacts, candidate state, and diagnostics and can resume after correction. It never guesses a mapping, silently skips a required source, or deletes the last valid publication.

Rollback atomically restores the last approved pointer set. The problematic snapshot is retained as `withdrawn` with actor, timestamp, reason, and replacement reference; published data is never edited or deleted in place.
