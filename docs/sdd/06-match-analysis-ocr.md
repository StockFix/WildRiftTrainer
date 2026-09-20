# SDD-06: Screenshot-Based Match Analysis

- **Status:** explicitly out of scope for the current product phase
- **Goal:** preserve a safe future design for evaluating a player's post-game screenshot without coupling the core product to OCR or an AI decision model.

## Current decision

Users may eventually upload a final scoreboard screenshot containing the player's identity, champions, items and team composition. That workflow is not part of the current MVP and must not block the patch data, item effectiveness or build-synergy work.

The current product does not:

- accept or persist player screenshots;
- identify a player among scoreboard rows;
- run OCR;
- infer a match state from an image;
- use TypeSafe's System One Models or Jev;
- provide real-time coaching or an in-game overlay;
- automate any action in Wild Rift.

The [TypeSafe System One and Jev announcement](https://typesafe.ai/blog/introducing-system-one-models-and-jev) is recorded as a possible future decision engine for structured outputs, not as a dependency or current implementation requirement.

## Future flow

```text
Upload image
   ↓
Validate format and size
   ↓
Preprocess locally or in an isolated service
   ↓
Detect scoreboard rows and regions of interest
   ↓
Recognize player names, champions, items and numbers
   ↓
Map detections to canonical IDs
   ↓
Show confidence and request human confirmation
   ↓
Create an ephemeral match analysis
```

## Future extracted data

- selected player identity, only after explicit user confirmation;
- player champion;
- allied and enemy champions;
- items per player;
- visible purchase order when the capture supports it;
- game result;
- visible statistics;
- screenshot language;
- coordinates, confidence and evidence crop for every detection.

The Reddit screenshot supplied for the concept is a product reference only. It was not used as a verified fixture because the hosted image returned `403 Forbidden` during retrieval. A future fixture must be obtained with permission or created synthetically.

## Human review

Each field can be `detected`, `confirmed`, `corrected` or `unresolved`. An analysis must not feed recommendations while critical fields remain unconfirmed.

The UI must show evidence crops beside detected values. The user can replace any detection with a value from the selected patch catalog.

## Privacy

- Process locally when feasible.
- Do not use images for training without separate consent.
- Do not keep images beyond configured retention.
- Remove EXIF metadata.
- Do not place image content or player names in logs.
- Define deletion and export behavior before enabling uploads.

## Future Jev integration boundary

If Jev is evaluated later, the integration must receive a typed, confirmed game state and return a constrained decision object. It must not receive unreviewed OCR output as truth. The surrounding rules engine remains responsible for:

- validating schema and allowed values;
- rejecting stale or incompatible patch data;
- applying safety and policy constraints;
- preserving the deterministic explanation;
- recording model, prompt/schema version and confidence.

Jev must never be the only source of truth for item legality or item definitions.

## Future errors

- illegible image;
- insufficient resolution;
- unsupported screen layout;
- unsupported language;
- unidentified patch;
- unmappable champion or item;
- obscured elements;
- ambiguous player identity;
- conflicting detections.

Every case requires correction or rejection, never completion by intuition.

## Exit criteria for a future phase

- A valid capture produces an editable list of detections.
- Every detection has confidence and evidence.
- The user confirms all critical fields.
- Images are deleted according to retention.
- An unconfirmed analysis cannot generate a definitive conclusion.
- The OCR fixture suite uses permitted or synthetic images.
- Any Jev output is schema-validated, versioned and auditable.
