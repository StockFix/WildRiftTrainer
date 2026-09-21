# SDD-07: Contextual recommendation engine

- **Status:** deferred; automatic recommendations are outside Spec 002
- **Objective:** define future recommendations that build on the contextual effectiveness model without making OCR or Jev a current dependency.

## Principle

The engine does not predict a victory. Evaluates whether the build covers identifiable threats and proposes alternatives based on versioned rules, patch data, and confirmed status.

## Entrance

- patch;
- champion and player role;
- current objects and order;
- gold available if known;
- enemy and allied champions;
- enemy objects if confirmed;
- threat tags;
- minute or phase of departure if known;
- active rules and their version.

## Exit

Each recommendation contains:

- suggested purchase object or action;
- priority;
- condition activated;
- covered threat;
- alternative;
- data evidence;
- limitations;
- qualitative confidence: high, medium or low;
- rules version.

## Initial tags

- `heavy_healing`;
- `high_magic_burst`;
- `high_physical_burst`;
- `frontline_tanks`;
- `high_crowd_control`;
- `attack_speed_pressure`;
- `critical_strike_pressure`;
- `multiple_assassins`;
- `split_push_pressure`.

Tags have patch versioned conditions. They are not activated solely by a champion's name if the patch settings do not confirm this.

## Rules

A rule has ID, patch, priority, conditions, solutions, exceptions, explanation and tests. Conceptual example:

```text
if threat = heavy_healing
and a compatible anti-healing solution exists for the champion
and it is not covered by the build
then recommend it with an explanation and alternatives
```
The rules should not impose a single purchase when there are multiple valid answers.

## Prioritization

Sort by:

1. confirmed threat and severity;
2. lack of response in the build;
3. champion and role support;
4. moment and gold available;
5. explicit efficiency;
6. contextual statistical evidence.

If essential context is missing, return conditional questions or recommendations.

## Assessment

Create annotated cases with input, expected threat, acceptable objects and minimal explanation. Measure coverage of threats, false positives, impossible recommendations and clarity of explanation. The accuracy of win rate cannot be the only criterion.

## Boundaries

- Do not affirm that an object was obligatory unless the rule defines it and the evidence supports it.
- Do not recommend against an unconfirmed threat.
- Do not use unconfirmed OCR as definitive input.
- Do not automate purchase or interaction with the game client.

## Acceptance criteria

- Every recommendation explains its condition.
- The result changes when changing the patch or rules version.
- Impossible recommendations are filtered.
- Ambiguous cases show alternatives and low confidence.
- The motor can be run offline with fixtures.