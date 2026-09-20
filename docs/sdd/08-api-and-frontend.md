# SDD-08: API, frontend and user experience

- **Status:** proposed
- **Objective:** define contracts between interface and domain without coupling the UI to the data source.

## API Principles

- Versioned answers.
- Stable IDs, localized names and separate metadata.
- Dates in ISO 8601 UTC.
- Errors structured with code, message for user and details for diagnosis.
- Explicit pagination for lists.
- Filters returned next to the normalized result.
- Origin included in each statistical resource.

## Top Resources

- `GET /api/v1/patches`
- `GET /api/v1/patches/{patchId}`
-`GET /api/v1/champions?patchId=...`
- `GET /api/v1/items?patchId=...&query=...`
-`GET /api/v1/champions/{championId}/builds?...`
-`POST /api/v1/build-calculations`
- `POST /api/v1/build-comparisons`
-`GET /api/v1/tier-lists?...`
- `GET /api/v1/sources/{sourceId}`

Import administrative routes should not be exposed to the anonymous client.

## Calculation response

```json
{
  "patchId": "7.1",
  "build": {"items": ["item-a", "item-b"]},
  "cost": 6800,
  "stats": {"attackDamage": 55},
  "goldEfficiency": {
    "value": 103.4,
    "status": "complete",
    "tableId": "gold-7.1-v1",
    "breakdown": []
  },
  "warnings": []
}
```
The example is contractual in meaning, it does not yet bind a language or framework.

## Screens

1. **Home**: access to patch, search engine and product explanations.
2. **Champion**: builds, filters, performance and context.
3. **Object**: statistics, efficiency, components, passives and limitations.
4. **Calculator**: ordered selection, results and breakdown.
5. **Comparator**: side by side differences.
6. **Tier lists**: visible criteria, filters and date.
7. **Analysis**: reserved for OCR phase.
8. **Operator**: reserved for import and approval.

## Mandatory UI States

- burden;
- available data;
- empty;
- recoverable error;
- validation error;
- insufficient data;
- obsolete data;
- partial calculation;
- patch conflict;
- source not available.

## SEO and links

Champion and item pages must have stable URLs by ID and patch. SEO metadata cannot hide that a figure belongs to a specific source and context.

## Performance

- Static catalogs cacheable by patch.
- Paginated queries.
- Instant build calculations on client or server, but with a single tested domain implementation.
- Optimized images and lazy loading.
- Do not send operator data to the public client.

## Acceptance criteria

- A client can reconstruct the context of a figure from the response.
- Errors are actionable.
- Mobile pages maintain the main actions.
- The UI does not invent text when a metric is missing.
- The API rejects incompatible filters and returns the applied parameters.