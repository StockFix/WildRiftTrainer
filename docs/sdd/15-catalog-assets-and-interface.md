# SDD-15: Catalog Assets and Interface Direction

- **Status:** obsolete; superseded by Spec 002 and the catalog migration plan
- **Objective:** define the first real catalog experience: complete champion and item indexes, visual assets and a recognizable theorycrafting interface.

## Obsolescence notice

Do not implement this document. Its 241-record catalog uses a PC League CommunityDragon endpoint and contains 173 ordinary PC/client records plus 68 Jade variants, not a Wild Rift roster. Its CommunityDragon hotlink and dependency-free vanilla decisions are also superseded.

The replacement contracts are:

- [`../specs/002-individual-build-constructor-mvp.md`](../specs/002-individual-build-constructor-mvp.md)
- [`../source-register.md`](../source-register.md)
- [`../migrations/001-replace-invalid-catalog.md`](../migrations/001-replace-invalid-catalog.md)
- [`08-api-and-frontend.md`](./08-api-and-frontend.md)

## Decision summary

### Use a generated static catalog for the first public version

The site remains a dependency-free static application. A versioned `data/catalog.json` is generated from source snapshots and published with the site. The browser does not scrape or query third-party pages during a user request.

This makes the first release reproducible and keeps source failures from breaking the catalog. A future import job can replace the generator without changing the card and filter contracts.

### Use patch `7.2e` as the first catalog snapshot

The obsolete prototype claimed 241 champions and 238 item records captured on 2026-09-20. Research later proved that the champion count combined PC League and Jade records and is invalid for Wild Rift.

### Use CommunityDragon for champion icons and primary item icons

Champion records and icon paths use the CommunityDragon game-data endpoints. Item records and gold-efficiency values use the Wild Rift Gold Efficiency `items_7_2e.yml` dataset. Item icons are matched to CommunityDragon assets by source item name and ID when possible; the original item image URL is retained as a fallback.

All assets remain labeled as external-source data. They are not described as official Riot API output.

### Prefer CDN references before vendoring binary assets

The first version stores source URLs instead of copying hundreds of image files into Git. This keeps the repository small and makes attribution and source updates visible. If CDN reliability becomes a user-facing problem, the next decision is to add a controlled asset cache with license and retention review; it must not happen silently in the frontend.

Every image has an accessible `alt` label. When an asset is unavailable, the UI should use a neutral placeholder and preserve the item or champion record.

## Interface contract

The public information architecture is:

1. **Champions:** searchable, role-filtered card index with local icon, name, alias and roles.
2. **Items:** searchable item grid with icon, category, cost, visible stats and source efficiency.
3. **Build planner:** entry point from a selected champion; it will reuse the existing deterministic calculation engine.
4. **Patch context:** persistent patch indicator and source statement, never hidden inside a tooltip.

The visual direction is a dark, compact theorycrafting workspace: fixed top navigation, browse sidebar, high-density cards, explicit filters and a separate planner call-to-action. It takes structural inspiration from established build tools without copying their branding, code or content.

## Decisions still required before live statistics

- **Statistics source:** select one source with explicit patch, region, rank and role semantics; do not combine current catalog data with unverified win-rate claims.
- **Patch updates:** choose a manual import review or a scheduled adapter only after source terms and layout stability are verified.
- **Asset hosting:** keep CDN references until availability is measured; then decide whether a cache is warranted.
- **Build dataset:** add real champion-build snapshots only when the source provides sample size, capture date and context.
- **Backend:** keep the current static architecture until operator imports, persistence or private user data require a server.
- **Localization:** keep canonical IDs and English source labels now; add localized labels as versioned fields rather than translating IDs.

## Acceptance criteria

- The public catalog shows all records in the versioned snapshot, not a hand-picked demo subset.
- Search, role filtering and A–Z ordering operate client-side without external requests.
- Champion and item cards expose a visual asset, accessible label and source-aware metadata.
- Missing image data does not remove a record from the catalog.
- The patch and capture date remain visible in the public interface and catalog metadata.
- No live statistic is displayed until its context and provenance contract is implemented.

## Sources

- CommunityDragon game-data index: https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/
- CommunityDragon champion icon assets: https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-icons/
- CommunityDragon item icon assets: https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/assets/items/icons2d/
- Wild Rift Gold Efficiency patch 7.2e: https://changchiyou.github.io/wildrift-gold-efficiency/en-US/7.2e/
- Wild Rift Gold Efficiency source repository: https://github.com/changchiyou/wildrift-gold-efficiency
- Riot Developer Portal, Data Dragon asset conventions: https://developer.riotgames.com/docs/lol
