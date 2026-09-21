# Wayfinder Map: Define the Individual Build Constructor MVP

- **Label:** `wayfinder:map`
- **Status:** closed
- **Tracker:** local Markdown

## Destination

Produce an approved product definition that is ready to hand over for planning and implementation of the individual Wild Rift build constructor MVP. It must define the patch-aware data contract, purchase-by-purchase calculation model, champion stat profile, stateful item handling, manual patch update workflow, user experience, and acceptance boundary without designing the later 5v5/OCR product.

## Notes

- Use grilling and domain modeling when resolving product or mathematical decisions.
- The primary workflow is champion and role selection followed by a legal, ordered sequence of shop purchases.
- Each step shows cost, raw stat value, raw gold efficiency, and changes to the selected champion's stats.
- Champion comparison is a per-stat profile against champions in the same role and at the same level, not one universal efficiency percentage.
- Champion fit uses separate qualitative, versioned rules rather than a fabricated aggregate percentage.
- Stateful items require explicit time or stack state and expose at least newly purchased and fully charged scenarios.
- Public China-server statistics remain omitted until a documented reuse basis exists; they may live only as private research fixtures.
- The first UI language is Spanish; canonical identifiers remain language-independent.
- A patch update is manually requested, validated, reviewed, and published. Historical snapshots remain immutable.
- Riot's Wild Rift directory and Tencent's Wild Rift hero feed independently establish the 141-record roster baseline. CommunityDragon PC data is not a Wild Rift roster source.
- The current GitHub credentials cannot access the private repository through the issue API, so this map uses the local Markdown tracker fallback.

## Decisions so far

- [Establish the Canonical Champion Roster and Stat Sources](./001-establish-canonical-champion-data.md): the current 241 records are 173 PC League entries plus 68 Jade variants; the MVP needs a 141-entry Wild Rift allowlist, namespaced source mappings, and a separately validated stat baseline.
- [Establish Source Usage and Attribution Constraints](./002-establish-source-usage-constraints.md): public availability and attribution do not grant reuse rights; WildRiftFire redistribution or automation needs permission, and every source requires field-level provenance and a separate rights basis.
- [Define the Legal Purchase Timeline](./003-define-purchase-timeline.md): replay patch-valid purchase and state-checkpoint events through six inventory slots, atomic component upgrades, one boot line, cumulative spend, and explicit temporal state; every legal prefix is analyzable.
- [Define the Champion Stat Profile](./004-define-champion-stat-profile.md): compare innate per-stat quantities against the same-role, same-level median and percentile with resource subcohorts, explicit form variants, coverage reporting, and item deltas kept separate.
- [Define Item Value, Stateful Effects, and Champion Fit](./005-define-item-value-and-fit.md): keep raw explicit-stat efficiency, measurable effects, nominal/effective champion impact, and rule-level mechanical fit separate, with partial valuations and explicit state and versions.
- [Define the Manual Patch Update Workflow](./006-define-manual-patch-update-workflow.md): one guided manual command builds or resumes a complete candidate, keeps incomplete patches in progress, requires audited approval, rotates active/previous snapshots atomically, and fails or rolls back without mutating history.
- [Prototype the MVP User Flow](./007-prototype-mvp-user-flow.md): use a Spanish-first guided action loop with progressive disclosure, persistent legal-timeline access, local/URL state, explicit uncertainty, and metric-specific replay against only the previous patch.
- [Choose the MVP Technical Shape](./008-choose-mvp-technical-shape.md): use a single-package React/TypeScript/Vite static SPA with shared pure domain code, a Node/TypeScript CLI, Zod contracts, immutable JSON snapshots, no public backend, and validated Vercel deployments.
- [Close the MVP Product Definition](./009-close-mvp-product-definition.md): reconcile every resolved decision into Spec 002, accepted/deferred SDDs, source and decision registers, ADR 0002, and the invalid-catalog migration plan.
- [Choose a Publishable MVP Source Strategy](./010-choose-publishable-source-strategy.md): publish only manually verified fields from a first-party-led candidate pipeline, use official Riot assets under the noncommercial fan policy, and keep uncleared China-server statistics private and non-distributed.

## Not yet specified

<!-- No remaining fog. The closure ticket reconciles the resolved contracts into implementation-ready specifications. -->

## Out of scope

- 5v5 post-game review and composition analysis.
- Screenshot upload, OCR, automatic panel completion, and VIP packaging.
- Runes.
- Automatic best-next-item recommendations and enemy-aware recommendations.
- Observed item-order performance unless a separate source with build order, context, and sample size is validated.
- Real-time overlays, game-client integration, and purchase automation.
- Accounts, cloud saves, and monetization.
