# Wild Rift Trainer context

This document defines the vocabulary of the product. It does not contain implementation decisions.

## Concepts

- **Patch**: version of the game to which the values of champions, items and statistics belong. No gameplay data is interpreted without a patch.
- **Active Patch**: current published snapshot under which the user authors and validates a purchase timeline.
- **Comparison Patch**: immediately previous published snapshot against which an active-patch timeline may be replayed without mixing data.
- **Patch Replay**: evaluation of the same canonical timeline events under another complete patch snapshot, reporting metric-specific differences and incompatibilities.
- **Champion**: playable character to which statistics, role, damage tags and observed builds are associated.
- **Item**: Purchasable in-game item with cost, stats, effects, tactical tags, and build relationships.
- **Build**: patch-compatible items and boot line held by a champion at a defined state.
- **Purchase Timeline**: ordered history that derives successive build states from purchases and explicit non-purchase state changes.
- **Purchase**: event that spends gold and changes inventory by acquiring a component or item or by completing an upgrade.
- **State Checkpoint**: event that changes explicit inputs such as champion level, game minute or item stacks without spending gold.
- **Build State**: inventory, cumulative spend and explicit champion or item state after replaying a purchase-timeline prefix.
- **Champion Stat Profile**: per-stat description of a champion's innate quantities relative to an eligible role cohort at the same patch and level.
- **Stat Cohort**: champions with a valid value for one statistic under the same patch, role, level and, when relevant, resource type.
- **Innate Stat**: value supplied by the champion and explicit form state before item contributions.
- **Build Stat Delta**: typed change contributed by the current purchase or accumulated purchase timeline.
- **Raw Stat Value**: gold represented by priced explicit, unconditional stats of an item's current form.
- **Gold Efficiency**: raw stat value relative to cost, expressed as a percentage and calculated with a patch-versioned gold-value table.
- **Effect Output**: measurable or qualitative result of a passive or active kept separate from raw gold efficiency.
- **Mechanical Fit**: explainable compatibility, condition, conflict or unknown relationship between an item mechanic and a champion mechanic.
- **Nominal Stat Delta**: stat quantity declared by an item before champion-specific limits or conversions.
- **Effective Stat Delta**: resulting change to champion state after deterministic limits, conversions and formulas.
- **Tactical value**: contextual utility of an object against a composition or threat. It is not equivalent to gold efficiency.
- **Win rate**: Win rate for a defined combination of champion, build, role, rank, region, patch and source.
- **Sample**: number of games supported by a statistic. A rate without sample size is not considered sufficient to order builds.
- **Source**: origin of an observed or declared data, with its collection method, date and conditions of use.
- **Private Data Candidate**: source field or artifact under review that cannot enter a public query or distributed fixture.
- **Verified Gameplay Field**: patch-specific field accepted by a reviewer with source, evidence, retrieval date and verification status.
- **Patch Update Run**: auditable manual operation that collects, verifies and reports candidate data for one explicit patch.
- **Patch Candidate**: complete-snapshot draft assembled by an update run but not available for public calculations.
- **In-Progress Patch**: incomplete patch candidate that may be announced publicly while the last approved patch remains active.
- **Approval Record**: immutable evidence identifying who accepted a candidate, when, why, and against which candidate and report hashes.
- **Published Snapshot**: immutable, compatible set of verified gameplay fields available to the public application.
- **Private Research Fixture**: non-distributed local data used only to evaluate behavior or interface contracts.
- **Threat**: relevant property of an enemy composition, such as healing, explosive magic damage, tanks or crowd control.
- **Recommendation**: conclusion derived by rules from data and context. You must explain what condition activated it.
- **Game analysis**: evaluation of a specific game based on data entered by the user, initially through screenshot and human review when the OCR is uncertain.

## Language limits

- **Build efficient** does not automatically mean **build with higher win rate**.
- **Efficient item** does not automatically mean **correct item for a specific game**.
- **Champion Stat Profile** does not mean gold efficiency or overall champion quality.
- **Mechanical Fit** does not mean a purchase recommendation.
- **In-Progress Patch** does not mean a published snapshot available for calculations.
- **Data from an external source** does not mean official Riot Games data or a licence to republish it.
- **Recommendation** does not mean guaranteed prediction of the outcome of a game.