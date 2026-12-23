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
- copy a schema-validated versioned URL containing canonical input IDs and events only. The candidate/demo A/B lab uses schema v4: independent ordered timelines, selected prefixes/side, explicit context/rules metadata, and the `sha256`/`snapshot-identity-v1` descriptor. It excludes derived projections, catalogs, gold maps and unverified data, and enforces bounded canonical JSON/base64url size. Restore rejects missing, changed or unsupported descriptors, conflicting context carriers, illegal timelines and malformed/legacy payloads before evaluation and restores no derived numeric result.

### Raw option explorer

The local candidate demo may expose a `RawOptionExplorer` for one valid `DraftComparison` side and timeline prefix. It enumerates only legal direct completed-item purchases under the immutable context and current timeline rules: full direct cost, no recipes or components, no duplicate IDs, one boot line and six inventory slots. The supplied catalog must also have a unique definition for every item ID; conflicting duplicate definitions fail closed before identity, price, provenance, efficiency, or transaction evidence is exposed. Results remain candidate evidence with item identity, price, raw standalone/marginal efficiency, valuation status, coverage and provenance. Numeric efficiency excludes partial, unknown, unpriced and conflict values; an excluded stat contributes zero while remaining visible as evidence. Raw efficiency is not build suitability, and the explorer does not emit contextual guidance.

Adding an option inserts the canonical item identity through the transactional timeline API. Invalid contexts, prefixes and edits fail closed without changing either draft. Candidate verification recomputes the exact complete immutable input bundle actually consumed (catalog shape/content, detached champion, valuation values/statuses and one frozen exclusion list); synthetic fixtures require an explicit non-candidate identity contract and never inherit candidate identity. Explorer reads and `add` revalidate instead of trusting a previous result, and return typed `snapshot-integrity-mismatch`/`snapshot-integrity-unavailable` failures.

## Local candidate stat progression

The private/local candidate build-maker may display ordered item-source declarations per selected prefix, separate from gold efficiency. For recognized unconditional flat rows, it may show captured champion base + cumulative same-key declared item delta = nominal arithmetic result only when the champion base field is present and unit-compatible. This is not an effective combat-stat calculation: candidate champion capture is patch-unspecified, growth is unscaled, and no caps or conversions are applied. Missing base fields stay unavailable rather than defaulting to zero.

The local completed-candidate build selector accepts only exact source category tokens `BOOTS`, `PHYSICAL DAMAGE ITEMS`, `MAGIC DAMAGE ITEMS`, `SUPPORT ITEMS`, `DEFENSE ITEMS`, and `ACTIVE ITEMS`; every category token on a selected record must be in that allowlist, and `evaluatedVariants` must be empty. Build readiness rechecks these source fields on the selected record as well as its ID, so an ID-preserving record substitution cannot make an excluded candidate locally complete. This local status does not validate recipes or in-game purchase legality.

Percentage rows remain separate source declarations. A sum may only be labelled as the sum of item-declared percentage points; effective percentage composition is unavailable unless a reviewed patch-aligned Wild Rift source establishes stacking, conversion, and cap rules. Conditional, formula/reference, unstable, and unmapped source rows remain excluded from numeric progression and are identified as such when surfaced; malformed/missing stat rows are counted as unparsed and excluded. No synergy, recommendation, or gameplay-optimality conclusion follows from this view.

## Comparator

Replays the active-patch timeline against the immediately previous published patch. It never compares unrelated timelines or mixes snapshot data.

Draft-to-draft comparisons also validate the shared context and both side contexts against the canonical champion/role, dataset, patch, rules, gold-table, and calculation context. Any mismatch is reported with typed reasons, suppresses numeric differences, and makes every timeline mutation (including prefix selection) fail closed without changing either draft. `compareDraftComparison` and the public `DraftComparison.result` accessor revalidate at read time; retained result, projection, and difference references remain integrity-aware, and shared draft paths fail closed if any owning comparison is invalid. Public draft paths guard cached projections and replay evidence as well, so input tampering cannot expose stale numeric differences or rebind a shared path through another valid comparison.

Columns:

- cost;
- explicit stats;
- efficiency;
- order;
- absolute difference;
- incompatible events;
- source and date.

## Accessibility and responsive

- A keyboard skip link precedes header/navigation, becomes visible on focus, and targets focusable main content with space below sticky navigation.
- All actions must be available with keyboard.
- The six build positions remain visible and actionable in the first desktop and 390×844 mobile views; on mobile the build panel precedes champion details. Empty-slot copy has flexible width and Add actions occupy a distinct column. Mobile retains readable slot copy, 44px actions, and no horizontal page scroll.
- Picker search and category filters apply to the full candidate set before the displayed-results limit; the displayed count reflects the filtered set.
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