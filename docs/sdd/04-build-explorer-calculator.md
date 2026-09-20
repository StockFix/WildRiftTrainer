# SDD-04: Build Explorer, Calculator and Comparison

- **Status:** proposed
- **Objective:** specify the player's main experiences.

## Contextual effectiveness view

The calculator must expose raw efficiency and contextual effectiveness as separate panels. Contextual effectiveness uses `10-contextual-item-effectiveness.md` and may include champion fit, build synergy, counter coverage, redundancy and observed performance.

When enemy composition is manually supplied, the user can evaluate the next purchase and the current build prefix. When it is absent, counter value is unknown and the UI must not convert unknown into zero.

## Build Explorer

### Input

- mandatory patch;
- champion;
- optional role depending on coverage;
- optional region and range;
- minimum number of games;
- sorting: win rate, popularity, efficiency or date;
- filter published and not obsolete data.

### Output

Each row shows objects in order, games, wins, win rate, pick rate if any, date, source, explicit efficiency added, and confidence or warning level.

### Rules

- The order of objects is preserved.
- The user can change the criteria without changing the filtered set.
- Active filters always appear visible.
- The system does not fill absent regions or ranges with data from another context.
- A sample less than the minimum does not enter the recommended view, but can be viewed in scan mode with warning.

## Calculator

### Flow

1. Select patch.
2. Select champion and optional role.
3. Add objects in order.
4. Validate compatibility and restrictions.
5. Calculate cost, explicit stats, efficiency and tags.
6. Show breakdown and compare with observed builds.

### States

- initial;
- incomplete selection;
- valid build;
- build with warnings;
- invalid build;
- item not available in patch.

### Interactions

- search by name and ID;
- navigation by components and final objects;
- delete or reorder objects;
- save a build locally without an account;
- copy a serialized URL with only IDs and patch, without sensitive data.

## Comparator

Allows you to compare two or more builds with the same champion, patch and context. If the context differs, show a descriptive comparison, not a direct ranking.

Columns:

- cost;
- explicit stats;
- efficiency;
- order;
- games and win rate;
- absolute difference;
- sample warnings;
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
- The comparator prevents direct conclusions between different patches.
- The provenance is accessible from each row or card.