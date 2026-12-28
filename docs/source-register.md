# Source Register

- **Status:** accepted for the MVP
- **Reviewed:** 2026-09-21
- **Policy:** a source may seed a private candidate without being approved for public redistribution. Publication is decided per field and asset.

## Riot Games Wild Rift website and patch notes

- **Owner:** Riot Games
- **Classification:** first-party
- **Use:** canonical roster evidence, patch identity, announced changes, champion pages, and approved official assets.
- **Publication basis:** noncommercial community use under Riot's current Legal Jibber Jabber policy.
- **Requirements:** display Riot's current non-endorsement notice; retain source URL, retrieval date, hash, and policy review date.
- **Limitations:** patch notes are deltas rather than complete catalogs; the licence is revocable and must be reviewed before monetization.
- **References:**
  - https://wildrift.leagueoflegends.com/en-us/champions/
  - https://wildrift.leagueoflegends.com/en-us/news/game-updates/
  - https://www.riotgames.com/en/legal

## Official game or first-party client material

- **Owner:** Riot Games or the applicable regional publisher.
- **Classification:** first-party visible game data.
- **Use:** manual verification of champion roles, base stats, growth behavior, item facts, recipes, restrictions, and effect formulas.
- **Publication basis:** verified factual fields under the same noncommercial project policy and source review.
- **Requirements:** record reviewer, capture date, patch, locale or region, evidence reference, and field-level status.
- **Limitations:** no private traffic inspection, client reverse engineering, credential use, or automated game interaction.

## Tencent Wild Rift hero feed and China-server statistics

- **Owner:** Tencent
- **Classification:** first-party regional publisher.
- **Use:** private corroboration of roster completeness; China-server statistics only in private research fixtures.
- **Public status:** not approved for public ingestion or redistribution because no sufficient reuse basis was established.
- **Requirements:** do not place uncleared raw data or derived public figures in distributed fixtures.
- **Reference:** https://lolm.qq.com/act/a20220818raider/index.html

## League of Legends Wiki Wild Rift data module

- **Owner:** community contributors; Riot retains rights in Riot content.
- **Classification:** community-maintained candidate source.
- **Use:** pinned private seed for champion base stats, growth, resources, range, and movement.
- **Public status:** no field is published until manually verified against first-party evidence.
- **Requirements:** retain revision, retrieval date, attribution, applicable CC BY-SA notice, and verification evidence.
- **Limitations:** the module warns that values still require checking.
- **Frozen capture:** raw artifact SHA-256 `165dfb99da66ca40ddc0dccaf8dcde77d5132cb9747708741b44988826939ca2`; patch is intentionally null and growth formulas remain unverified.
- **References:**
  - https://wiki.leagueoflegends.com/en-us/Module:ChampionDataWR/data?action=raw
  - https://wiki.leagueoflegends.com/en-us/League_of_Legends_Wiki:Copyrights

### Local candidate demo champion portraits

- **Use:** portraits displayed only in the local 7.3b candidate demo; not gameplay data and not included in the public build.
- **Mapping:** frozen champion candidate ID to the exact `WR:<champion name>` page returned by the League of Legends Wiki MediaWiki pageimages API; no fuzzy name matching.
- **Provenance:** `src/data/demo-champion-art-index.json` records page and image URLs, retrieval timestamp, bytes, validated image MIME type, and SHA-256 per cached file. The cache script rejects non-image/HTML bodies and records unavailable page mappings for local neutral fallback.
- **Attribution/source:** https://wiki.leagueoflegends.com/en-us/Category:Wild_Rift_champions and per-record source-page URLs in the local manifest.
- **Boundary:** local-only candidate assets under `src/data/champion-art/`; no runtime network requests and no public redistribution artifact.

## Wild Rift Gold Efficiency

- **Owner:** changchiyou and repository contributors; Riot retains rights in Riot content.
- **Classification:** community-maintained candidate source.
- **Use:** pinned private seed for item facts, stat-price derivations, formula text, and external reference values.
- **Public status:** verified normalized facts may be published; all prices and efficiency values are recomputed locally.
- **Requirements:** preserve the MIT notice for covered work, repository commit, artifact hash, retrieval date, and field-level verification.
- **Limitations:** the MIT licence does not clear Riot or third-party images and data.
- **Frozen capture:** upstream revision `afe82ba7168ae2d049a1ac6e8b60a2f6fae2524d`; item raw SHA-256 `ffa236dfe9fe514e2956cdabe2637efe21deae94fc0a3e0ec9f891670cc0c57e`; stats raw SHA-256 `1dcf27cb8be366542e206dd0d9562b7f6b17a0a77a1e4187a9cfeb66632108f6`.
- References:
  - https://github.com/changchiyou/wildrift-gold-efficiency/tree/afe82ba7168ae2d049a1ac6e8b60a2f6fae2524d
  - https://github.com/changchiyou/wildrift-gold-efficiency/blob/afe82ba7168ae2d049a1ac6e8b60a2f6fae2524d/LICENSE

### Local builder item source override: Patch 7.3b

- **Use:** current local build maker only; exact source and isolation contract in [ADR 0007](./adr/0007-frozen-patch-7-3b-source-build-maker.md).
- **Pinned source:** `https://raw.githubusercontent.com/changchiyou/wildrift-gold-efficiency/d0ed4a1d13e655c11b2a0af5d25fdff34aa9d7bc/_data/items_7_3b.yml` at commit `d0ed4a1d13e655c11b2a0af5d25fdff34aa9d7bc`.
- **Capture:** `2026-10-18T22:45:06Z`, 95,255 bytes, SHA-256 `de2e37f400b4f5db3f0232901f0a286d43604b40db3359c71c7fc6e95ce237a6`.
- **Boundary:** candidate and unverified; source amount/formula are displayed without execution; no item art is cleared. The earlier 7.3 YAML remains historical only and is never used as fallback or blended into the 7.3b builder.

### Patch 7.3i candidate preview inputs

- **Boundary:** These sources feed only the separate, unverified local and Pages candidate preview described in [ADR 0009](./adr/0009-patch-7-3i-candidate-preview.md). They do not satisfy SDD-11/13 or Spec 002 verified publication, and do not clear unrelated gameplay data or third-party art for redistribution.
- **Items:** `changchiyou-wildrift-gold-efficiency-items-7.3i`, pinned to upstream commit `557295e67e9627bb63eb1cd34dc34e2c26acfd63`; captured `2026-12-28T12:08:40.755Z`, 95,253 bytes, SHA-256 `be43ffbd83a35d78f30e318bb1c191b9576b63643a4832039178ebcafdc458b5`. The source's stats-only classification excludes passive-only changes, including passive-only healing and damage redirection; these effects are absent and unverified in this preview. Values remain candidates; no old item fields are used as fallback. The public candidate bundle retains attribution to changchiyou and repository contributors, the upstream `Copyright (c) 2024 changchiyou` line, and a link to the pinned MIT notice. It also attributes the Wiki-derived champion data to League of Legends Wiki contributors and links the applicable CC BY-SA notice. These notices do not broaden candidate-only permission or clear other game data or artwork.
- **Champions:** `league-wiki-wild-rift-champion-data`; captured `2026-12-28T12:08:40.985Z`, 229,726 bytes, SHA-256 `a8324ae0fa2ab72f33d4f8ded15880f991fb59959ec76bbecdfc2520673652d3`; revision `artifact-sha256:a8324ae0fa2ab72f33d4f8ded15880f991fb59959ec76bbecdfc2520673652d3`. Champion patch context remains null. The 144-name Riot listing captured `2026-12-28T10:57:36.797Z` (SHA-256 `34bdefd254beb611b8fdf44f21435d715f8049d1c797aad7b5011fbce8a6276b`) is only a canonical identity-match check, not gameplay-field verification.
- **References:**
  - https://raw.githubusercontent.com/changchiyou/wildrift-gold-efficiency/557295e67e9627bb63eb1cd34dc34e2c26acfd63/_data/items_7_3i.yml
  - https://github.com/changchiyou/wildrift-gold-efficiency/blob/557295e67e9627bb63eb1cd34dc34e2c26acfd63/LICENSE
  - https://wiki.leagueoflegends.com/en-us/Module:ChampionDataWR/data?action=raw
  - https://wiki.leagueoflegends.com/en-us/League_of_Legends_Wiki:Copyrights
  - https://wildrift.leagueoflegends.com/en-us/champions/

## WildRiftFire

- **Owner:** North Rock Media Inc.
- **Classification:** third-party editorial and statistical website.
- **Use:** human research only.
- **Public status:** not approved for automated extraction, copied tables, or republication without written permission.
- **Limitations:** its user agreement restricts copying and republication; attribution to official China-server data does not grant reuse rights.
- **References:**
  - https://www.wildriftfire.com/stats
  - https://www.wildriftfire.com/user-agreement

## CommunityDragon

- **Owner:** community project; Riot retains rights in Riot assets.
- **Classification:** unofficial scraped client-data conduit.
- **Use:** historical research explaining the invalid current catalog only.
- **Public status:** excluded from the canonical Wild Rift roster and runtime asset strategy.
- **Limitations:** the current repository imported PC League records and Jade variants from a non-Wild-Rift endpoint; no sufficient Wild Rift-specific asset or caching basis was established.
- **Reference:** https://www.communitydragon.org/documentation

## Source review gates

Before a field becomes public, the update report must establish:

1. source identity and classification;
2. retrieval timestamp, revision, and content hash;
3. patch, locale, region, and context where applicable;
4. documented reuse and attribution basis;
5. canonical ID mapping and reviewer;
6. first-party verification evidence for community-seeded facts;
7. accepted, warned, excluded, or rejected field status;
8. calculation and rule versions for every derived result.
