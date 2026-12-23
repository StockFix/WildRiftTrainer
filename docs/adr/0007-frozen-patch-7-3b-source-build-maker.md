# ADR 0007: Frozen Patch 7.3b source-backed local build maker

- Status: accepted for local candidate demo only
- Date: 2026-10-18
- Supersedes: only the item-source choice in ADR 0004/0005 for the current interactive demo; historical artifacts remain immutable and isolated

## Context and decision

The earlier local demo used `_data/items_7_3.yml` and could not substantiate 7.3b parity. The operator located the actual `_data/items_7_3b.yml` source at the immutable upstream revision below. The current interactive builder now uses only this frozen 7.3b artifact for item records, direct stat contributions, source amount and source formula. The previous 7.3 artifact is retained only as a historical migration/audit input; no field falls back to it or is blended into the active 7.3b catalog.

- Source: `https://raw.githubusercontent.com/changchiyou/wildrift-gold-efficiency/d0ed4a1d13e655c11b2a0af5d25fdff34aa9d7bc/_data/items_7_3b.yml`
- Upstream commit: `d0ed4a1d13e655c11b2a0af5d25fdff34aa9d7bc` (upstream commit message: “Add Wild Rift patch 7.3b page”)
- Capture time: `2026-10-18T22:45:06Z`
- Raw byte count: `95255`
- Raw SHA-256: `de2e37f400b4f5db3f0232901f0a286d43604b40db3359c71c7fc6e95ce237a6`
- Raw artifact: `operator/raw/items_7_3b.yml` (local-only/ignored; not copied to public output)
- Normalized runtime artifact: `src/data/demo-items-7-3b-candidates.json`
- Parser/schema: `items-candidate-v2-source-record`

The importer validates the exact raw byte count and SHA-256 before generating the compact artifact. Every YAML item record, including heterogeneous source fields and original `stats`, `amount`, `formula`, `image`, and category values, is retained in `sourceRecord`; executable evaluation of formula strings is forbidden. `amount` and `formula` appear as source-published reference evidence only. The builder does not independently calculate gold efficiency or multipliers.

## Calculation and UI boundary

The demo displays source numeric stat rows and uses only recognized, finite, unconditional values without `passive`, `formula`, `ratio`, `ref`, `ref_type`, or unstable markers in item totals. Conditional, formula/reference, unstable, and unmapped channels remain visible and excluded. Item totals are directly added to the selected champion's captured base fields; champion growth is displayed without level scaling because no reviewed formula is in this task's source contract. Item art is cached locally from YAML image URLs for personal local use: 121 of 177 unique image URLs returned supported image bytes and are bundled only in `dist-demo`, each with source URL, byte length and SHA-256 in `src/data/demo-item-art-index.json`; 56 unavailable URLs use the neutral placeholder and preserve the retrieval outcome. The application has no runtime network or remote image requests. The art cache is not part of the public build and this demo is not published or deployed.

The champion name, role, resource and base/growth fields use the frozen ChampionDataWR capture (SHA-256 `97efb0b0bd10fb9367ecb65fba234805ebd401f94c6989bbd962628844aa0c6c`, 226400 bytes, captured `2026-10-18T22:42:16Z`, Last-Modified `Fri, 16 Oct 2026 14:12:36 GMT`). Its patch remains unspecified and all values remain candidate/unverified. The module has no image field; roster artwork is not copied into the demo.

The public publication manifest remains blocked. The demo is local-only, candidate-only, and not approved for release. The upstream MIT repository license does not clear Riot or third-party art; cached item images are used only in this personal local demo, are isolated to the demo build, and carry source URL/hash provenance. No champion art is bundled: ChampionDataWR has no image field, so the UI uses a neutral local placeholder and does not invent a portrait source. The 7.3b source version is now labelled truthfully as `7.3b`, not 7.3 or 7.3a, and is still not a verified game-data snapshot.
