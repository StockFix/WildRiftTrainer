# SDD-04: Guided Build Constructor and Patch Replay

- **Status:** accepted for Spec 002
- **Objective:** specify the player's main experiences.

## Result separation

The constructor exposes raw efficiency, measurable effects, champion stat impact, and mechanical fit as separate panels. It does not include enemy composition, observed performance, or automatic alternatives.

## Observed Build Explorer

Deferred. No observed-build or public meta-statistics source is approved for the MVP.

## Calculator

### Flow

1. Use the active published patch.
2. Select champion, approved role, and level.
3. Add one legal purchase or state checkpoint.
4. Validate inventory, recipes, restrictions, and explicit state.
5. Show immediate cost, efficiency, stat, effect, fit, and warning results.
6. Repeat, review the timeline, and optionally replay it under the previous patch.

### States

- initial;
- incomplete selection;
- valid build;
- build with warnings;
- invalid build;
- item not available in patch;
- state checkpoint;
- complete five-item-plus-boot build;
- previous-patch event not reproducible.

### Interactions

- search by name and ID;
- navigation by components and final objects;
- edit through a compact timeline only when all downstream events remain legal;
- save a build locally without an account;
- copy a schema-validated versioned URL containing canonical input IDs and events only.

## Comparator

Replays the active-patch timeline against the immediately previous published patch. It never compares unrelated timelines or mixes snapshot data.

Columns:

- cost;
- explicit stats;
- efficiency;
- order;
- absolute difference;
- incompatible events;
- source and date.

## Accessibility and responsive

- All actions must be available with keyboard.
- The icons have an accessible name.
- The table has alternative cards on mobile.
- Color is not the only sign of a tier or warning.
- The figures are accompanied by text and unit.

## Acceptance criteria

- A user can calculate a build without authenticating.
- Cost and stats are updated without reloading the page.
- Incompatible builds are not presented as valid.
- Patch replay reports metric-specific deltas and never declares a global winner.
- The provenance is accessible from each row or card.