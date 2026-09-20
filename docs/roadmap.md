# Initial roadmap

## Phase 0: Documentation foundation

- MVP functional specification.
- Domain vocabulary.
- Architecture and data model.
- ADR of scope and origin.

**Output:** The team can discuss the product using common terms and detect open decisions.

## Phase 1: deterministic core

- Configure web application and automated quality.
- Create fixtures from a small patch.
- Implement champion entities, objects and builds.
- Implement gold efficiency with testing.
- Implement build calculator.

**Output:** A manually entered build produces reproducible and explainable results.

## Phase 2: explorer and rankings

- Filters for patch, role, rank, region and minimum number of games.
- Table of observed builds.
- Tier list of objects.
- Build comparator.
- Sample, date and source indicators.

**Output:** a player can explore and compare data without mixing contexts.

## Phase 3: data pipeline

- Canonical import format.
- Validation and error reporting.
- Immutable Snapshots.
- Tool to update a patch.
- Adapters only for sources whose legality and conditions allow their use.

**Output:** a data update is auditable and reproducible.

## Phase 4: Match analysis

- Screenshot upload.
- Assisted OCR.
- Manual confirmation of uncertain champions and items.
- Threat detection.
- Report on successes and itemization opportunities.

**Output:** the user obtains an analysis of a game and can correct the OCR input.

## Phase 5: Contextual recommender

- Rules versioned per patch.
- Prioritization by threat, time of departure and available gold.
- Explanation of each recommendation.
- Offline evaluation on annotated cases.

**Output:** each recommendation has a condition, alternative and verifiable reason.

## Outside the committed roadmap

- Overlay in real time.
- Continuous screen reading.
- Automation within the client.
- Unauthorized integration with private services.