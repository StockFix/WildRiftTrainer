# ADR 0005: Local candidate build-efficiency lab and language boundary

- **Status:** accepted for the local candidate demo and its unverified GitHub Pages preview
- **Date:** 2026-09-28
- **Scope:** Patch 7.3 candidate-only build-efficiency exploration
- **Supersedes:** none

## Context

Spec 002 remains incomplete. The public application has no approved active or previous Wild Rift snapshot, so `public/data/publication-manifest.json` remains intentionally `blocked` and the public route must continue to fail closed. The repository can still support deterministic local inspection of frozen Patch 7.3 candidate artifacts, provided that this work is kept separate from the public MVP contract and does not imply data approval.

The next roadmap increment is therefore a bounded Candidate Build-Efficiency Lab, available in the local demo and as an unverified GitHub Pages preview. It is not an implementation of later comparison or option features and does not relax the verified-snapshot publication gate.

## Decision

Define the local product as the **Patch 7.3 Candidate Build-Efficiency Lab**. It may expose only candidate-demo use cases and must label their results as candidate, draft, exploratory, partial, unavailable, or conflict where applicable.

### Candidate-demo use cases

The candidate lab has two explicitly named use cases:

- `DraftComparison`: compare two typed candidate drafts under the same Patch 7.3 candidate dataset, shared context, and calculation rules. Comparison is prefix-based and reports observable metric differences and incompatibilities; it does not select a winner or produce a recommendation.
- `RawOptionExplorer`: inspect a bounded set of raw-efficiency options from the same candidate dataset and shared context. Options are direct, full-cost purchases of completed items only. The explorer reports explicit-stat inputs, calculation status, coverage, provenance, and limitations; it does not rank, recommend, or infer contextual suitability.

These names and meanings are local candidate-demo vocabulary. They must not be presented as public Spec 002 use cases until the public snapshot and approval requirements are complete.

### Preserve `PatchReplay`

`PatchReplay` keeps its Spec 002 meaning: replay the same canonical timeline under the active published patch and the immediately previous published patch, then report metric-specific deltas and incompatible events without mixing snapshots or substituting events. `DraftComparison` is not a rename, shortcut, or candidate-data implementation of `PatchReplay`.

Until verified active and previous snapshots exist, the candidate lab must not claim that it performs public `PatchReplay`. A candidate-versus-candidate draft comparison and an active-versus-previous published replay are different contracts, even when both show prefix differences.

The item-source UX may present the frozen source-audit landing page for Patch `7.3a` as contextual provenance. The bundled local item artifact remains the sole runtime input; the demo does not scrape that page, fetch remote assets, or promote the source to verified/public status. If the local artifact cannot substantiate a field or formula, the renderer keeps it partial, unknown, excluded, or conflict.

### Shared context and item scope

Both candidate use cases use one explicit, immutable evaluation context. The context identifies the Patch 7.3 candidate dataset, champion and role inputs when present, level or checkpoint inputs when present, ordered timeline prefix, calculation/rules version, and provenance context. The use cases must not mix patches, datasets, roles, levels, source conditions, or rules versions silently; missing or unsupported inputs remain visible as unavailable, partial, unknown, or conflict.

The option boundary is deliberately narrow:

- only direct, full-cost purchases of completed item candidates;
- no component purchases, recipes, upgrades, build-tree inference, sales, refunds, income simulation, or alternate purchase-cost assumptions;
- no inferred role restrictions or champion-specific legality beyond the explicit candidate contract;
- no passive or active value folded into raw explicit-stat efficiency;
- no automatic alternatives, aggregate scores, or observed-performance inputs.

### Candidate language and provenance

The interface and serialized results must make the candidate status unmistakable. They must:

- use `candidate`, `local demo`, `draft`, `raw`, `exploratory`, `partial`, `unavailable`, `unknown`, or `conflict` when those states apply;
- keep observed source fields, locally derived values, and any future recommendations separate;
- expose the exact patch (`7.3`), candidate dataset identity, source IDs, capture dates, source revisions or artifact hashes when available, calculation/rules version, coverage, unresolved inputs, and caveats;
- preserve formulas and derivation chains for derived-candidate values;
- state that community or third-party source material is candidate evidence and is not thereby official, verified, licensed, or approved for redistribution;
- keep candidate artifacts and local assets out of public snapshot queries and the publication manifest.

The candidate lab must not use the following claims or labels for a candidate result: **best**, **recommended**, **optimal**, **champion-fit**, **role-fit**, **verified**, **official**, **published**, or **release-ready**. A raw-efficiency output is not a contextual suitability claim, and a mechanical explanation is not a recommendation.

### Operational and publication boundaries

This ADR authorizes no data-ingestion expansion and no verified-snapshot publication or deployment. The candidate preview may be deployed from the Pages-specific static bundle, subject to all of these boundaries:

- no recipes and no new external sources;
- no runtime network fetches, remote gameplay-data requests, or remote assets;
- no credentials, accounts, or secret material;
- no verified-snapshot publication or mutation of the public manifest;
- no claim that the local candidate demo is the accepted public Spec 002 MVP.

Only frozen artifacts already admitted to the candidate demo may be used in either local or Pages preview. Any future source, asset, formula, or verified-snapshot publication change requires its own evidence and review under the existing source and publication boundaries.

### Evaluation result contract

The raw-efficiency evaluator emits an immutable context identity containing `candidate-demo`, dataset ID, Patch 7.3, rules version, gold-table identity/artifact/revision/hash, calculation version, candidate verification status, champion and role, and an explicit list of excluded inputs. Context construction detaches caller-owned nested objects and arrays, deep-freezes the complete graph, and computes the identity from the detached graph before storing it. Every statistic breakdown carries its own point, interval, or unknown evidence, bounds, source/derivation status, and unresolved inputs; renderers do not reconstruct that evidence from a global table.

Computational completeness is separate from verification and publication. A computationally complete result remains candidate and not publishable, and a complete result always has a numeric percentage. Non-positive purchasable costs are rejected. Zero-explicit-stat items report zero raw explicit-stat efficiency plus an effect/passive-not-evaluated warning. Context or table/version mismatches are typed `notComparable` rather than silently combined. Conflicting approved isolators remain visible as typed conflict provenance, but every disputed statistic is removed from the usable numeric derivation values.

### Timeline and prefix consistency

The candidate timeline uses a versioned `candidate-completed-items-only-v2` rule contract: at most six inventory slots, one boot line, no duplicate completed-item IDs, empty recipes, and full direct item cost. Timeline replay, reorder, removal, and replacement are discriminated operations. A rejected edit reports a stable code, the first affected event and reason, and leaves the canonical draft unchanged; it never returns a truncated or empty successful timeline. Historical component-repeat heuristics remain separate from this candidate policy through an explicit synthetic-test rule seam.

Each evaluated purchase prefix exposes one typed projection labelled `Prefix N of M`. Its replayed inventory, transaction spend, checkpoint inputs, item stats, innate/base channel, supported passive channel, effective totals, and all efficiency channels are derived from the same replayed prefix state. Reordering direct-only items can change intermediate prefixes, but equal final item sets retain equal final totals.

## Consequences

- The roadmap can add deterministic candidate exploration without weakening the fail-closed public route.
- Candidate comparisons and raw options remain useful for local UI/domain work while their status, provenance, uncertainty, and limitations stay visible.
- `PatchReplay` remains available for its original verified-snapshot contract rather than accumulating a misleading second meaning.
- Recipes, recommendations, role/champion suitability, external runtime dependencies, and public release remain explicitly deferred.
- Public Spec 002 is still incomplete, and `public/data/publication-manifest.json` must remain blocked until an independently verified snapshot is approved and published through the operator workflow.

## Acceptance checks for this contract

- The candidate lab vocabulary contains only `DraftComparison` and `RawOptionExplorer`; no later comparison or option implementation is implied by this ADR.
- Any candidate output carries the shared context and candidate provenance required above.
- Direct full-cost completed-item scope is enforced without recipe inference.
- Candidate language does not make any forbidden claim.
- The public manifest remains `blocked` with `activePatchId: null`.
