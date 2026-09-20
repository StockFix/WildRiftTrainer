# Establish the Canonical Champion Roster and Stat Sources

- **Parent:** [Define the Individual Build Constructor MVP](./mvp-build-constructor-map.md)
- **Label:** `wayfinder:research`
- **Status:** closed
- **Assignee:** `645b257b-6002-43d0-9ec7-1492d59f05b6`
- **Blocks:** [Define the Champion Stat Profile](./004-define-champion-stat-profile.md), [Choose a Publishable MVP Source Strategy](./010-choose-publishable-source-strategy.md)

## Question

Which verifiable, patch-versioned sources and mappings should define the Wild Rift champion roster, valid roles, base stats, per-level scaling, resource system, and icons, and what validation reliably excludes skins, variants, and non-champion CommunityDragon records?

## Resolution comment

Research completed on 2026-09-20.

- Riot's official Wild Rift directory and Tencent's Chinese Wild Rift hero feed independently contain 141 champion records. They are suitable roster cross-checks, although their current feeds are capture-time snapshots rather than historical patch archives.
- Riot's five player positions are Solo, Jungle, Mid, Duo, and Support. Champion class and playable position are separate concepts.
- Riot patch notes authoritatively identify patch changes but publish deltas rather than complete stat baselines.
- The League of Legends Wiki Wild Rift module supplies broad base-stat, growth, resource, range, and movement data, but explicitly warns that its values still need checking. A pinned revision can be a candidate baseline, not unquestioned authority.
- WildRiftFire position groupings are editorial and must not define canonical role eligibility.

The existing 241-record catalog was generated from CommunityDragon's PC League `champion-summary.json`, not a Wild Rift endpoint. It contains 173 ordinary PC/client champion records and 68 `Jade_*` mode variants. CommunityDragon separately identifies the same 68 variants in `jade-champions.json`. PC patch versions cannot be mapped to Wild Rift patches.

Publication validation must use the captured official Wild Rift roster as an allowlist, require exactly one canonical record per roster entry, namespace every source ID, maintain reviewed patch-valid mappings, separate class from position, reject Jade records and placeholders, and prevent recursive skin or asset enumeration from creating champions. Every snapshot retains raw artifacts, hashes, retrieval metadata, locale, mapping version, and patch confidence.

### Evidence

- [Riot Wild Rift champion directory](https://wildrift.leagueoflegends.com/en-us/champions/)
- [Tencent Wild Rift hero feed](https://game.gtimg.cn/images/lgamem/act/lrlib/js/heroList/hero_list.js)
- [Riot position definitions](https://wildrift.leagueoflegends.com/en-us/news/dev/dev-picking-your-position/)
- [Riot patch 7.2e notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-72e/)
- [League Wiki Wild Rift champion data](https://wiki.leagueoflegends.com/en-us/Module:ChampionDataWR/data?action=raw)
- [CommunityDragon PC champion summary](https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-summary.json)
- [CommunityDragon Jade variants](https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/jade-champions.json)
