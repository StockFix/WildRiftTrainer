# Prototype the MVP User Flow

- **Parent:** [Define the Individual Build Constructor MVP](./mvp-build-constructor-map.md)
- **Label:** `wayfinder:prototype`
- **Status:** closed
- **Assignee:** Ivan
- **Blocked by:** [Define the Legal Purchase Timeline](./003-define-purchase-timeline.md), [Define the Champion Stat Profile](./004-define-champion-stat-profile.md), [Define Item Value, Stateful Effects, and Champion Fit](./005-define-item-value-and-fit.md)
- **Blocks:** [Choose the MVP Technical Shape](./008-choose-mvp-technical-shape.md)

## Question

What is the simplest Spanish-first interaction and information hierarchy that lets a player choose patch, champion, role, and level; enter a legal purchase timeline; inspect every step; distinguish raw value, stat impact, qualitative fit, and independent meta context; and understand partial or uncertain results on desktop and mobile?

## Prototype asset

- **Throwaway branch:** `prototype/mvp-user-flow`
- **Commit:** `15cf006`
- **File:** `prototype-mvp-user-flow.html`
- **Run:** `python3 -m http.server 4180`, then open `http://localhost:4180/prototype-mvp-user-flow.html?variant=A`

The prototype offers three deliberately different information hierarchies:

- **A — Workspace:** champion profile, purchase timeline, and selected-step inspector visible together.
- **B — Guided flow:** one decision at a time, with detail progressively disclosed.
- **C — Comparison ledger:** purchase states arranged as columns to emphasize deltas across the complete timeline.

Arrow buttons and keyboard left/right switch variants while preserving the selected variant in the URL.

## Resolution comment

Variant B, the guided flow, is the primary MVP direction. The prototype remains on the throwaway branch as the primary design source; it is not production code.

### Main flow

1. Select champion, approved role, and level under the active patch.
2. Repeat a guided action loop: choose a legal purchase or state checkpoint, then inspect its immediate result.
3. Review the complete purchase timeline and optionally replay it against the immediately previous patch.

Patch, champion, role, and level remain visible. Champion or role changes require confirmation and reset an incompatible timeline. A level change creates or updates explicit state. Users author only against the active patch.

### Purchase selection and feedback

- Search and category filters lead to components and completed items.
- Recipe trees expose build paths and a separate section shows upgrades available from current inventory.
- The selector does not rank or recommend items.
- After each action, the primary summary shows step and cumulative cost, cumulative raw efficiency, principal effective stat changes, inventory progress, and visible warnings.
- Standalone and marginal efficiency, formulas, effect outputs, mechanical-fit contributions, versions, and sources use progressive disclosure.
- A compact timeline remains available for legal edits. An edit that would invalidate later steps is disabled with the violated rule and affected step.

### Responsive hierarchy

Desktop uses a guided primary action with a persistent summary beside it. Mobile uses one content column, a collapsible summary, and a fixed next-action control. All information remains keyboard accessible, and color is never the only state indicator.

### Uncertainty and meta context

Every affected value carries a visible textual status: complete, partial, unknown, or insufficient sample, with cause and completion action where one exists.

If a publishable meta-statistics source is approved, compact champion context appears during champion selection and detailed context appears in final review. It never enters purchase efficiency or item-fit calculations.

### Persistence and sharing

The anonymous MVP autosaves locally and can serialize patch, canonical IDs, role, level, and timeline events into a shareable URL. It has no account requirement.

### Previous-patch replay

The current build timeline may be replayed against only the immediately previous snapshot. Review shows current and previous values, metric-specific deltas, and changed-step markers. Missing items, recipes, or rules are labelled not reproducible and are never substituted automatically.

The UI reports which metrics increased or decreased; it does not declare that the whole build improved or worsened without an explicit future decision criterion.
