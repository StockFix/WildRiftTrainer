# ADR 0006: Reviewed candidate Wild Rift growth formula

- Status: accepted for the local candidate demo only
- Date: 2026-10-02
- Scope: Patch 7.3 candidate timeline projections

## Decision

The local candidate demo applies the documented non-linear champion-stat growth equation to the observed champion deltas. This is a calculation rule, not approval of the underlying champion values for publication.

For a regular growing stat, where `base` is the level-1 value, `growth` is the captured growth coefficient, and `n` is the integer champion level:

`stat = base + growth * (n - 1) * (0.7025 + 0.0175 * (n - 1))`

Wild Rift attack-speed growth is captured as a percentage and uses the champion's attack-speed ratio:

`attackSpeed = baseAttackSpeed + attackSpeedRatio * growthTerm / 100`

The demo clamps its deterministic purchase-position levels to 1 through 15 and retains fractional results internally. Visible formatting may round for presentation, but calculations and effective-stat totals retain the original precision.

## Evidence and boundary

The equation is documented by the League of Legends Wiki's champion-statistic reference, and the Wild Rift champion data module exposes the corresponding `*_base`, `*_lvl`, `as_ratio`, and `as_lvl` fields:

- https://wiki.leagueoflegends.com/en-us/Champion_statistic
- https://wiki.leagueoflegends.com/en-us/Module:ChampionDataWR/data?action=raw

The frozen champion artifact remains a community-maintained candidate capture with no declared patch and an independent-verification requirement. Therefore `wildRiftCandidateGrowth` is explicitly candidate-only, is not used by the public application, and must not be described as first-party patch verification. A future patch review may replace or disable the rule without changing the item, passive, or efficiency aggregation seams.

## Consequences

- Purchase positions 1/3/6 now produce coherent nonzero innate growth where the candidate has a nonzero growth coefficient.
- Fractional growth remains available to effective-stat and prefix calculations.
- Reordering a timeline recomputes both the position level and the moved item's effective champion contribution.
- The demo must show the formula and candidate boundary in its UI and provenance documentation.
