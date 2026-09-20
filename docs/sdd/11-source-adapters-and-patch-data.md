# SDD-11: Source adapters and patch dataset contract

- **Status:** proposed
- **Goal:** define how Wild Rift Trainer consumes the two user-approved reference projects without coupling the product to their current HTML or file layout.

## Reference sources

### Champion statistics adapter

The [statsWR scraper](https://github.com/HuiDiHu/statsWR/blob/main/webscraper/scraper.py) uses Selenium and BeautifulSoup to load the Tencent Wild Rift statistics page, click role tabs, and extract champion name, win rate, pick rate and ban rate. The visible implementation writes role-specific text files and does not itself provide stable internal champion IDs, patch metadata or a general-purpose import contract.

Wild Rift Trainer must therefore wrap it with an adapter that:

- records the source URL, retrieval time and adapter revision;
- records the selected role;
- parses localized names and percentages into typed fields;
- maps names to canonical champion IDs through a versioned mapping;
- rejects ambiguous or unmapped names;
- records the source's available patch and region semantics instead of guessing them;
- stores the raw artifact before normalization;
- does not treat the source as official Riot data.

The first implementation may reuse the extraction idea, but should not copy its output format as the product's canonical format.

### Item and gold-efficiency adapter

The [Wild Rift Gold Efficiency site](https://changchiyou.github.io/wildrift-gold-efficiency/en-US/7.2e/) publishes patch-specific item data, formulas, base stat prices and calculated amounts. Its repository stores patch data in versioned YAML files such as `items_7_2e.yml` and `stats_7_2e.yml`.

The adapter must preserve:

- item name and stable local ID;
- patch identifier;
- cost;
- explicit stat list;
- passive and active variants;
- formula text when supplied;
- calculated amount as a reference value;
- category;
- image URL as presentation metadata;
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

The actual schema may use a typed language, but these fields are mandatory in meaning.

## Patch mapping

Source patch labels must be mapped explicitly. `7.2e`, `7.2E` and any alternative label are not merged by string normalization alone. A patch mapping record contains source label, canonical label, mapping reason, reviewer and date.

If statsWR does not expose an unambiguous patch, the imported snapshot is labelled `patchUnknown` and cannot be used for patch-specific rankings until reviewed.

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
4. publish only the selected value with a provenance note;
5. retain the rejected value for audit.

## Automation boundary

The scraper runs as a scheduled or manual data job, never during a public request. Selenium failures, source layout changes, rate limits or unavailable pages must leave the last approved snapshot intact.

Automated scraping is subject to the source's terms, robots policy and applicable law. The adapter must support a manual fixture path so development and tests do not depend on live scraping.

## Acceptance criteria

- Both sources can be imported into the same canonical envelope.
- A source layout change fails validation visibly instead of producing corrupt data.
- Patch and champion mappings are auditable.
- Precomputed gold-efficiency values are independently recomputed.
- Live source failure does not remove the last approved dataset.
- Fixtures can run the complete pipeline offline.

## Sources

- [HuiDiHu/statsWR scraper](https://github.com/HuiDiHu/statsWR/blob/main/webscraper/scraper.py)
- [statsWR repository](https://github.com/HuiDiHu/statsWR)
- [Wild Rift Gold Efficiency, patch 7.2e](https://changchiyou.github.io/wildrift-gold-efficiency/en-US/7.2e/)
- [Wild Rift Gold Efficiency repository](https://github.com/changchiyou/wildrift-gold-efficiency)
