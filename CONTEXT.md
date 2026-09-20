# Wild Rift Trainer context

This document defines the vocabulary of the product. It does not contain implementation decisions.

## Concepts

- **Patch**: version of the game to which the values of champions, items and statistics belong. No gameplay data is interpreted without a patch.
- **Champion**: playable character to which statistics, role, damage tags and observed builds are associated.
- **Item**: Purchasable in-game item with cost, stats, effects, tactical tags, and build relationships.
- **Build**: ordered set of objects associated with a champion, role, patch and statistical source.
- **Gold Efficiency**: Relative value of an item's explicit statistics versus its cost, expressed as a percentage and calculated with a table of base values.
- **Tactical value**: contextual utility of an object against a composition or threat. It is not equivalent to gold efficiency.
- **Win rate**: Win rate for a defined combination of champion, build, role, rank, region, patch and source.
- **Sample**: number of games supported by a statistic. A rate without sample size is not considered sufficient to order builds.
- **Source**: origin of an observed or declared data, with its collection method, date and conditions of use.
- **Threat**: relevant property of an enemy composition, such as healing, explosive magic damage, tanks or crowd control.
- **Recommendation**: conclusion derived by rules from data and context. You must explain what condition activated it.
- **Game analysis**: evaluation of a specific game based on data entered by the user, initially through screenshot and human review when the OCR is uncertain.

## Language limits

- **Build efficient** does not automatically mean **build with higher win rate**.
- **Efficient item** does not automatically mean **correct item for a specific game**.
- **Data from an external source** does not mean official Riot Games data.
- **Recommendation** does not mean guaranteed prediction of the outcome of a game.