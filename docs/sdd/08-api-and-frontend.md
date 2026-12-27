# SDD-08: Static Data Contracts, Frontend and User Experience

- **Status:** accepted for Spec 002
- **Objective:** define contracts between interface and domain without coupling the UI to the data source.

## Contract principles

- Versioned answers.
- Stable IDs, localized names and separate metadata.
- Dates in ISO 8601 UTC.
- Errors structured with code, message for user and details for diagnosis.
- Zod runtime validation at every file and URL boundary.
- Origin and calculation versions included in every gameplay result.

## Public static resources

The verified Spec 002 application exposes only the publication manifest and content-hashed complete approved snapshots, with approved assets and public source/approval metadata. A separate Pages candidate preview may bundle its frozen candidate records and cached artwork; it is not a public snapshot query and does not change manifest status.

Candidates outside this explicitly bounded preview, raw artifacts, detailed operator reports, and administrative commands are not shipped to the anonymous client.

## Calculation response

```json
{
  "patchId": "7.1",
  "timeline": {"events": [{"type": "purchase", "itemId": "item-a"}]},
  "cost": 6800,
  "stats": {"attackDamage": 55},
  "goldEfficiency": {
    "value": 103.4,
    "status": "complete",
    "tableId": "gold-7.1-v1",
    "breakdown": [],
    "coverage": 1
  },
  "effects": [],
  "mechanicalFit": [],
  "versions": {},
  "warnings": []
}
```
The example is contractual in meaning, it does not yet bind a language or framework.

## Screens

1. **Constructor setup**: active patch, champion, approved role, and level.
2. **Guided action loop**: purchase or checkpoint selection with immediate result.
3. **Timeline review**: compact editable event history and full breakdown.
4. **Patch replay**: current-versus-previous metric deltas and incompatibilities.
5. **Champion and item details**: verified fields, recipes, effects, and provenance.

## Mandatory UI States

- loading;
- available data;
- empty;
- recoverable error;
- validation error;
- insufficient data;
- obsolete data;
- partial calculation;
- patch conflict;
- source not available.

## Routes and links

Constructor, champion, and item pages have stable client routes. Share URLs contain a compact versioned input payload and never store derived values.

## Performance

- Static catalogs cacheable by patch.
- Lazy active/previous snapshot loading through a small manifest.
- Instant build calculations in the browser through one tested domain implementation.
- Optimized images and lazy loading.
- Do not send operator data to the public client.

## Acceptance criteria

- A client can reconstruct the context of a figure from the response.
- Errors are actionable.
- Mobile pages maintain the main actions.
- The UI does not invent text when a metric is missing.
- Runtime schemas reject incompatible snapshots and share payloads with actionable errors.