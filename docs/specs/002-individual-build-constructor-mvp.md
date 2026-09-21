# Spec 002: Individual Build Constructor MVP

- **Status:** accepted
- **Owner:** Ivan
- **Decision map:** [Define the Individual Build Constructor MVP](../wayfinder/mvp-build-constructor-map.md)
- **Supersedes:** [Spec 001](./001-mvp-plataforma.md)

## Problem

Wild Rift players cannot easily see how each purchase changes their champion, how much explicit stat value they receive for the gold spent, or how the same ordered build changes between the current and previous patches. Existing sources mix raw efficiency, effects, observed performance, and subjective recommendations.

## Destination

Deliver a Spanish-first, anonymous, guided build constructor that evaluates every legal purchase or state checkpoint for one champion, role, level, and patch. Results remain deterministic, reproducible, source-aware, and explicit about missing or unpriced information.

## Primary workflow

1. Select a champion, approved role, and level under the active patch.
2. Add a legal component, completed item, boot upgrade, enchantment, or state checkpoint.
3. Inspect step cost, cumulative spend, explicit-stat efficiency, effective champion-stat changes, measurable effects, mechanical-fit contributions, and warnings.
4. Repeat until the build contains five completed non-boot items and one completed boot line.
5. Review the timeline and optionally replay it against the immediately previous patch.
6. Save locally or share a versioned URL.

Every legal prefix is useful and analyzable; a complete build is not required to inspect results.

## Product rules

### Patch context

- Users author only against the active published patch.
- The same timeline may be replayed against only the previous published patch.
- Patch data is never mixed.
- Older snapshots remain immutable for audit but are not normal authoring choices.
- Patch comparison reports metric-specific changes and incompatibilities, never an unsupported global better/worse verdict.

### Purchase timeline

- The timeline contains `Purchase` and `StateCheckpoint` events.
- Inventory has six slots and at most one boot line.
- Components occupy slots until an atomic upgrade consumes them.
- Completed items may be bought directly for full cost.
- Duplicate, recipe, family, slot, and boot rules are versioned by patch.
- Sales, refunds, undo, and income simulation are outside the MVP.
- Invalid edits are disabled with the violated rule and affected step.

### Champion profile

- Innate stats are compared with eligible champions in the same role, patch, and level.
- Each supported stat shows an index against the cohort median and an average-rank percentile.
- Resource stats use same-resource subcohorts.
- At least five valid values are required for index and percentile.
- Missing values are not imputed and coverage is visible.
- Initial form defines the cohort profile; transformed forms are explicit state variants.
- Item deltas never alter the innate percentile.

### Item value and effects

- Raw gold efficiency contains only explicit, unconditional stats of the current item form.
- Gold per point is derived from an isolating basic component or a non-circular documented derivation.
- Unpriced stats produce a known minimum and partial status, never an invented value.
- Standalone item, marginal transaction, and cumulative build efficiency remain separate.
- Passives and actives have a separate effect panel.
- Numerical effects require patch-specific formulas, explicit inputs, measurable outputs, sources, and tests.
- Stateful items use explicit stacks or checkpoints and show actual, initial, and fully charged states where applicable.

### Mechanical fit

- Fit rules report independent `compatible`, `conditional`, `conflict`, or `unknown` contributions.
- MVP rules cover resource/range compatibility, documented ratios, stat conversions, and effect activation.
- Absence of a rule means unknown.
- The MVP has no aggregate fit score, enemy-composition recommendation, or observed-performance adjustment.

### Data and provenance

- Public results use only verified fields from immutable published snapshots.
- Every result exposes patch, source, capture date, and calculation versions.
- The public application makes no runtime request to external gameplay-data sources.
- Uncleared China-server statistics remain private research fixtures and do not appear in public builds.
- Missing approved images use a neutral placeholder.

## User experience

- The primary interface is a guided flow.
- Desktop shows the current action with a persistent summary.
- Mobile uses one column, a collapsible summary, and a fixed next action.
- Item selection supports search, category filters, recipe navigation, and upgrades available from inventory.
- Primary feedback after each event shows step/cumulative cost, cumulative efficiency, effective stat changes, inventory progress, and warnings.
- Formulas, marginal/standalone efficiency, effects, fit, versions, and sources use progressive disclosure.
- Complete, partial, unknown, and insufficient-sample states are textual and never color-only.

## Acceptance scenarios

### S1 — Start an active-patch build

**Given** a published active snapshot  
**When** the player selects a champion, an approved role, and a level from 1 to 15  
**Then** the constructor starts an empty timeline under that exact patch and shows the champion's supported innate profile with coverage and provenance.

### S2 — Add a legal purchase

**Given** a legal timeline prefix  
**When** the player purchases a component or completed item allowed by the patch  
**Then** inventory, incremental cost, cumulative spend, explicit stats, and all available result panels update without reloading.

### S3 — Complete an atomic recipe

**Given** owned components for a valid recipe  
**When** the player completes the target item  
**Then** the selected components are consumed, their slots are released, only remaining recipe cost is charged, and no stat or gold is counted twice.

### S4 — Reject an illegal timeline

**Given** later events that depend on the current timeline  
**When** an edit would exceed slots, create a forbidden duplicate, violate an item family, add a second boot line, or invalidate a recipe  
**Then** the edit is disabled and the interface names the violated rule and first affected event.

### S5 — Evaluate every legal prefix

**Given** one or more legal events  
**When** the player selects a timeline step  
**Then** the interface shows standalone item efficiency, marginal transaction efficiency, cumulative build efficiency, nominal and effective stat deltas, and explicit result status for that prefix.

### S6 — Handle unpriced stats and excluded effects

**Given** an item with an unpriced explicit stat or an effect excluded from raw efficiency  
**When** it is evaluated  
**Then** the interface reports known minimum value, coverage, unpriced contributions, and a separate effect panel without presenting the partial percentage as total item value.

### S7 — Evaluate a stateful item

**Given** an item whose result depends on level, time, stacks, or transformation state  
**When** the player supplies a state checkpoint  
**Then** the affected outputs use that explicit state and remain reproducible; missing inputs produce unknown or partial contributions rather than guessed progression.

### S8 — Complete a build

**Given** a legal timeline  
**When** inventory reaches five completed non-boot items and one completed boot line  
**Then** the timeline is labelled complete while preserving every intermediate prefix and calculation.

### S9 — Replay against the previous patch

**Given** a timeline authored under the active patch and a published previous snapshot  
**When** the player requests comparison  
**Then** the same canonical events are replayed under the previous snapshot and the interface reports per-metric deltas, changed steps, and non-reproducible events without substitutions or mixed data.

### S10 — Save and share anonymously

**Given** any valid draft or complete timeline  
**When** browser state is restored or a versioned share URL is opened  
**Then** canonical input events are schema-validated and reconstructed without an account or stored derived values.

### S11 — Prepare a new patch

**Given** an explicit canonical patch ID  
**When** the operator invokes the guided patch-update command  
**Then** it creates or resumes a complete-snapshot candidate, preserves source artifacts and hashes where permitted, applies reviewed deltas, and produces human and machine validation reports.

### S12 — Keep incomplete patches out of calculations

**Given** missing core fields or blocking validation errors  
**When** the update run reaches review  
**Then** the candidate remains `inProgress`, the active snapshot remains unchanged, and public users may see only an update-in-progress notice.

### S13 — Approve, publish, and roll back atomically

**Given** a candidate with complete core coverage and no blocking errors  
**When** the operator records audited approval  
**Then** publication atomically rotates active, previous, and archived pointers; if verification fails or rollback is requested, the last approved pointers are restored and the defective snapshot is retained as withdrawn.

## Technical constraints

- React, TypeScript, and Vite static SPA.
- Node.js/TypeScript operator CLI in the same npm package.
- Zod runtime contracts shared across web, CLI, snapshots, and URLs.
- Pure deterministic domain and application layers independent of React, filesystem, and network.
- Immutable content-hashed JSON snapshots with a small active/previous manifest.
- Reducer-based browser state with URL and local-storage adapters.
- Vitest, React Testing Library, and Playwright.
- Vercel preview deployments and validated production deployment from `main`.
- No public backend or database in the MVP.

## Explicitly deferred

- Public win/pick/ban statistics and observed build rankings.
- Tier lists and composite scores.
- Automatic next-item recommendations.
- Enemy or allied composition analysis.
- Runes.
- Screenshot upload, OCR, 5v5 panel population, and VIP packaging.
- Accounts, cloud saves, and multi-operator administration.
- Monetization; it requires a new legal and source review.
- Real-time overlay, game-client integration, or action automation.
