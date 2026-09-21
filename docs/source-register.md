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
- **References:**
  - https://wiki.leagueoflegends.com/en-us/Module:ChampionDataWR/data?action=raw
  - https://wiki.leagueoflegends.com/en-us/League_of_Legends_Wiki:Copyrights

## Wild Rift Gold Efficiency

- **Owner:** changchiyou and repository contributors; Riot retains rights in Riot content.
- **Classification:** community-maintained candidate source.
- **Use:** pinned private seed for item facts, stat-price derivations, formula text, and external reference values.
- **Public status:** verified normalized facts may be published; all prices and efficiency values are recomputed locally.
- **Requirements:** preserve the MIT notice for covered work, repository commit, artifact hash, retrieval date, and field-level verification.
- **Limitations:** the MIT licence does not clear Riot or third-party images and data.
- **References:**
  - https://github.com/changchiyou/wildrift-gold-efficiency
  - https://github.com/changchiyou/wildrift-gold-efficiency/blob/main/LICENSE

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
