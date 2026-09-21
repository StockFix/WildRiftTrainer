# Spec 001: Build Analysis MVP

- **Status:** obsolete
- **Superseded by:** [Spec 002: Individual Build Constructor MVP](./002-individual-build-constructor-mvp.md)

This document preserves the original broad data-platform proposal for history. Its observed-build rankings, tier lists, and public statistical ingestion are not part of the accepted MVP. Implementations must use Spec 002.

## Problem

Wild Rift players need to compare builds and items with patch information, win rate, sample size and gold efficiency in one place. Metrics are usually separated between websites and do not always make it clear which patch, region, range or source they belong to.

## Solution

Build a web application that allows:

1. Check champions, items and patches.
2. Compare observed builds for a champion and context.
3. Calculate and explain the gold efficiency of objects.
4. Create a manual build and view its aggregated metrics.
5. Sort builds by popularity, win rate, efficiency and a configurable combination.
6. Show the origin, date, patch and sample size of each result.

The MVP will not be conversational nor will it depend on an LLM.

## User Stories

1. As a player, I want to select a patch so as not to mix stats from different versions.
2. As a player, I want to search for a champion by name to check their builds.
3. As a player, I want to filter by role, rank, region, and minimum sample size.
4. As a player, I want to see the win rate of a build along with the number of games.
5. As a player, I want to know the date and source of each statistic.
6. As a player, I want to sort builds by win rate to find the ones with the best observed performance.
7. As a player, I want to sort builds by number of games to find the most popular ones.
8. As a player, I want to check the gold efficiency of each item.
9. As a player, I want to see what base stats contribute to the efficiency calculation.
10. As a player, I want to distinguish between explicit efficiency and the value of unquantified passives or actives.
11. As a player, I want to select objects to build a manual build.
12. As a player, I want to see the total cost of my build.
13. As a player, I want to see the explicit statistics added from my build.
14. As a player, I want to see the aggregate efficiency of my build and understand how it is calculated.
15. As a player, I want to compare two builds under the same patch and context.
16. As a player, I want to know the limitations of the comparison when the samples are small.
17. As a player, I want to see a tier list of items for the selected patch.
18. As a player, I want to see a tier list of builds separating popularity and performance.
19. As an operator, I want to import data from a versioned source without silently modifying historical data.
20. As an operator, I want to validate the imported data before publishing it.
21. As an operator, I want to mark a data as obsolete when the patch or source changes.
22. As a maintainer, I want to recalculate derived metrics without manually editing each record.
23. As a maintainer, I want to reproduce the efficiency calculation with the same base values.
24. As a user, I want the application to communicate when a data is estimated, incomplete or unofficial.

## Implementation decisions

### Functional scope

- The MVP will be a responsive web application.
- The domain will be modeled around `Patch`, `Champion`, `Item`, `Build`, `StatisticSnapshot` and `GoldValueTable`.
- All statistical data will be tied to a patch and a source.
- The interface will separate three main views: build explorer, build calculator and item catalog.
- MVP recommendations will be explainable rankings and rules, not AI-generated text.

### Data

- Static champion and item data may be maintained as versioned files during the MVP.
- Match statistics will be treated as imported snapshots, not timeless truths.
- Each import will retain capture date, source, context, sample size and validation status.
- The application must be able to display `no data`, `insufficient data` and `unverifiable data` as distinct states.

### Gold efficiency

- The calculation will use base values per statistic obtained from basic components defined for the same patch.
- Explicit efficiency will be: monetary value of explicit statistics divided by the cost of the item, multiplied by 100.
- Passives, actives, conditional effects and non-quantifiable utility will be displayed separately and will not be silently mixed in the percentage.
- If the base value of a statistic is missing, the system will not invent a price: it will mark the calculation as partial.

### Ranking

- Win rate will not be displayed without sample size.
- The default ranking will prioritize transparency: win rate, games, interval or confidence level when available, and date.
- Gold efficiency and win rate will be independent rankings before providing a composite score.
- Any composite score must show its weights and allow its components to be inspected.

### Player Data and OCR

- The automatic ingestion of profiles or games is left out of the MVP.
- The next phase may accept a final game capture, detect uncertainties and request manual confirmation.
- A real-time overlay or a function that automates actions within the game will not be built without expressly reviewing policies, security and technical feasibility.

## Testing decisions

- Tests will validate observable behavior and domain results, not private implementation details.
- The efficiency formula will be tested with normal cases, objects without explicit statistics, missing statistics and rounding.
- It will be tested that snapshots from different patches or contexts are not mixed.
- The ranking will be tested with small samples, ties, obsolete data and incomplete builds.
- Validation of invalid imports and source traceability will be tested.
- The calculator will be tested with repeated or incompatible costs, statistics and items.
- Main views will be tested with loading, error, empty and insufficient data states.
- Test data will include small, versioned fixtures, not live scraping.

## MVP acceptance criteria

- The user can select a patch and consult its objects.
- The user can build a manual build and obtain cost and calculated metrics.
- Each visible statistical percentage has source, patch and sample size.
- The efficiency calculation is reproducible with the base value table visible.
- Statistics from different patches are not mixed.
- The system differentiates insufficient data from total absence of data.
- There is an automated validation of the published fixtures.
- The application has a documented path to update a patch.
- It is not stated that the data is official if there is no confirmation from the source.

## Out of scope

- Chat with AI or RAG.
- Authenticated access to Riot accounts.
- Private API or reverse engineering of Riot services.
- Overlay in real time.
- Automation of purchases or actions within the game.
- Guaranteed win prediction.
- Initial support for all regions and ranges if sources do not offer those cuts.
- Monetization, user accounts and multi-operator panel.

## Notes

The availability, legality and terms of use of any external sources should be verified before automating scraping or redistribution. The application must be able to work with manually loaded and versioned datasets while the data strategy is resolved.