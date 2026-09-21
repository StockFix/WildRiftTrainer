# SDD-11: Source adapters and patch dataset contract

- **Status:** accepted for Spec 002
- **Goal:** define the private candidate adapters and verification boundary without coupling public snapshots to source layouts.

## Reference sources

### Champion roster and stat candidates

Riot's Wild Rift champion directory supplies manually reviewed roster evidence. First-party game or published material supplies role and field verification. A pinned League Wiki revision may seed private champion-stat candidates, but no field is public until a reviewer records first-party evidence.

The adapter records source URL, retrieval time, revision, locale, artifact hash, candidate field, canonical mapping, reviewer, verification evidence, and status. Ambiguous or unverified fields are excluded.

### Item and gold-efficiency adapter

The [Wild Rift Gold Efficiency site](https://changchiyou.github.io/wildrift-gold-efficiency/en-US/7.2e/) publishes patch-specific item data, formulas, base stat prices and calculated amounts. Its repository stores patch data in versioned YAML files such as `items_7_2e.yml` and `stats_7_2e.yml`.

The private candidate adapter must preserve:

- item name and stable local ID;
- patch identifier;
- cost;
- explicit stat list;
- passive and active variants;
- formula text when supplied;
- calculated amount as a reference value;
- category;
- source URL and repository commit or artifact hash.

We recompute the amount from normalized inputs and compare it with the supplied amount. A difference becomes a warning or rejection according to tolerance and cause. We never silently copy a precomputed percentage without retaining its inputs.

## Canonical import envelope

```json
{
  "datasetId": "wildrift-gold-efficiency-7.2e",
  "source": {
    "id": "changchiyou-wildrift-gold-efficiency",
    "url": "https://github.com/changchiyou/wildrift-gold-efficiency",
    "method": "versioned-repository",
    "retrievedAt": "2026-09-20T00:00:00Z",
    "artifactHash": "..."
  },
  "patch": "7.2e",
  "records": [],
  "adapterVersion": "1.0.0"
}
```

Zod schemas implement this envelope and preserve these fields in meaning.

## Patch mapping

Source patch labels must be mapped explicitly. `7.2e`, `7.2E` and any alternative label are not merged by string normalization alone. A patch mapping record contains source label, canonical label, mapping reason, reviewer and date.

An ambiguous source patch remains a private candidate and cannot enter a published snapshot.

## Name mapping

Champion names may be localized or written in a source-specific language. Mapping requires:

- normalized display name;
- source-language name;
- canonical champion ID;
- patch validity;
- mapping confidence;
- reviewer for ambiguous cases.

Mappings are data, not code constants hidden inside the scraper.

## Reconciliation

When sources disagree:

1. keep both raw values;
2. compare patch and context metadata;
3. classify as context mismatch, timing mismatch, naming mismatch or unresolved conflict;
4. require first-party verification before publishing the selected field;
5. retain the rejected value for audit.

## Automation boundary

Adapters run only through the manually invoked operator CLI, never during a public request. Source failures, layout changes, rate limits, or unavailable pages leave the last approved snapshot intact.

Collection is allowed only when the source register establishes a sufficient basis. Tests use local fixtures and never depend on live sources.

## Acceptance criteria

- Approved candidate sources can enter the same typed envelope.
- A source layout change fails validation visibly instead of producing corrupt data.
- Patch and champion mappings are auditable.
- Precomputed gold-efficiency values are independently recomputed.
- Source failure does not remove the last approved dataset.
- Fixtures can run the complete pipeline offline.

## Sources

The canonical list and usage status live in [`../source-register.md`](../source-register.md).
