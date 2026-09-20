# SDD-06: Analysis of games using OCR

- **Status:** proposed for later phase
- **Goal:** convert a final screenshot into reviewable data without feigning certainty.

## Scope

The first version accepts a screenshot of the results screen. It does not capture the screen continuously, it does not inspect the game process and it does not operate as an overlay.

## Flow

```text
Subir imagen
   ↓
Validate format and size
   ↓
Preprocess locally or in an isolated service
   ↓
Detect regions of interest
   ↓
OCR names and numbers
   ↓
Recognize icons
   ↓
Map to canonical IDs
   ↓
Show confidence and request confirmation
   ↓
Create an ephemeral analysis
```
## Extracted data

- player champion;
- allied and enemy champions;
- items per player;
- visible order if the capture allows it;
- game result;
- visible statistics;
- capture language;
- coordinates and confidence of each detection.

## Human review

Each field can be in `detected`, `confirmed`, `corrected` or `unresolved` state. An analysis is not used to recommend if it contains unconfirmed critical fields.

The UI should show evidence clippings next to the detected value. The user can replace a detection with a value from the patch catalog.

## Privacy

- Process locally when feasible.
- Do not use the image to train models without separate consent.
- Do not keep the image beyond the configured retention.
- Remove EXIF metadata.
- Do not record the image or its content in logs.

## Errors

- illegible image;
- insufficient resolution;
- unsupported screen layout;
- language not supported;
- unidentifiable patch;
- non-mappable champion or item;
- covered elements.

In each case you should ask for correction or reject the analysis, not complete it by intuition.

## Acceptance criteria

- A valid capture produces an editable list of detections.
- Each detection has confidence and evidence.
- User can correct all critical fields.
- The image is deleted based on retention.
- An unconfirmed analysis does not generate a definitive conclusion.
- The system works with a collection of annotated fixtures without using real captures in automated tests.