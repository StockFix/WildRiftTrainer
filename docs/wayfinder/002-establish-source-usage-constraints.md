# Establish Source Usage and Attribution Constraints

- **Parent:** [Define the Individual Build Constructor MVP](./mvp-build-constructor-map.md)
- **Label:** `wayfinder:research`
- **Status:** closed
- **Assignee:** `c5e057bb-532b-4878-abce-7f16d73a4c22`
- **Blocks:** [Choose a Publishable MVP Source Strategy](./010-choose-publishable-source-strategy.md)

## Question

What do the current terms, attribution requirements, access mechanisms, and practical stability of WildRiftFire, CommunityDragon, Riot-published material, and Wild Rift Gold Efficiency permit for manual extraction, derived calculations, stored snapshots, icon linking or caching, and public display?

## Resolution comment

Research completed on 2026-09-20. This is evidence for a later product decision, not legal advice.

- WildRiftFire is operated by North Rock Media, not Riot or Tencent. Its statistics page says it republishes official China-server statistics, but its user agreement restricts copying, modification, distribution, retransmission, and publication to personal noncommercial use unless written permission is obtained. Public access and attribution do not grant reuse rights.
- Tencent's official China-server page publishes win, pick, and ban rates by role and rank for reference. No permission for systematic extraction or republication was established.
- CommunityDragon describes its service as scraped Riot client data operating in a legal gray area. Riot owns the assets; no Wild Rift-specific asset licence, service-level agreement, hotlink permission, or caching permission was found.
- Riot's Legal Jibber Jabber allows revocable, noncommercial fan projects subject to its required non-endorsement notice. Riot's terms prohibit unauthorized scraping of Riot services. No supported Wild Rift data API was found.
- `changchiyou/wildrift-gold-efficiency` uses an MIT licence for the author's covered work, but that licence cannot clear Riot assets or third-party data. Its item facts remain secondary inputs that require validation against Riot patch notes.

Consequently, the MVP must not automate or republish WildRiftFire tables without permission. It must distinguish source ownership from data origin, preserve field-level provenance, and independently review rights for data, code, and images.

### Evidence

- [WildRiftFire statistics](https://www.wildriftfire.com/stats)
- [WildRiftFire User Agreement](https://www.wildriftfire.com/user-agreement)
- [Tencent China-server statistics](https://lolm.qq.com/act/a20220818raider/index.html)
- [CommunityDragon documentation](https://www.communitydragon.org/documentation)
- [Riot Legal Jibber Jabber](https://www.riotgames.com/en/legal)
- [Riot Terms of Service](https://www.riotgames.com/en/terms-of-service)
- [Riot Developer Policies](https://developer.riotgames.com/policies/general)
- [Wild Rift Gold Efficiency licence](https://github.com/changchiyou/wildrift-gold-efficiency/blob/main/LICENSE)
