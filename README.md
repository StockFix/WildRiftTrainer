# Wild Rift Trainer

Wild Rift Trainer is a patch-aware build constructor for *League of Legends: Wild Rift*.

The accepted MVP guides a player through legal purchases and state checkpoints, explains cost and explicit-stat efficiency, shows champion stat changes, and replays the same timeline against the previous patch. Public statistics, automatic recommendations, OCR, 5v5 analysis, and runes are deferred.

## Current state and boundaries

The public application reads only `public/data/publication-manifest.json` and content-addressed snapshots. The checked-in manifest is intentionally `blocked` (`activePatchId: null`) because no complete, independently verified Wild Rift snapshot has been approved. The public route therefore fails closed; it does not import the demo, the old `data/catalog.json`, or `src/data/development-snapshot.ts`.

### Snapshot identity contract

Snapshot identity is `sha256` over UTF-8 bytes of the versioned `canonical-json-utf8` serialization defined in `src/domain/snapshot-identity.ts` (`snapshot-identity-v1`). Canonical JSON sorts object keys by code-unit order, keeps array order, and uses JSON number/string/boolean/null semantics; unsupported `undefined`, non-finite numbers, functions, symbols, and bigint values are unavailable. The digest is computed from snapshot content after removing only the reserved identity declaration carriers (`patch.snapshotId`, top-level declaration aliases, and the optional `snapshotIdentity` descriptor), so it never authenticates a wrapper containing its own claimed ID. It covers patch and rules declarations, champion/item records, provenance, gold/valuation inputs, excluded inputs, and relevant candidate metadata. The operator hash and browser/publication loader call this same serializer and algorithm.

The declared digest and (when present) manifest identity descriptor must use exactly `sha256` and `snapshot-identity-v1`; the computed digest must match both the snapshot declaration and the expected manifest identity. Conflicting declaration carriers (`snapshotId`, `snapshotHash`, `contentHash`, `declaredHash`, or algorithm/version aliases) are rejected rather than ignored. Any changed value, missing schema field, unsupported algorithm/version, or unavailable content fails closed with typed `snapshot-integrity-mismatch` or `snapshot-integrity-unavailable` evidence. Canonicalization makes key order irrelevant, but it does not normalize numeric values, array order, Unicode, or omitted fields. The candidate demo extends the same identity contract across the exact complete records, champion record, provenance, valuation values/statuses, frozen exclusions, and calculation metadata consumed by evaluation. Every comparison read, timeline mutation, prefix selection, and raw-option exploration revalidates those inputs; cached numeric results are never trusted after runtime tamper. Share/local restore and publication return the same typed integrity codes and do not restore derived results.

For interface and domain testing while verified snapshot publication is blocked, `demo.html` loads a separate 7.3i source-backed candidate builder. The same constructor is published on GitHub Pages at `https://stockfix.github.io/WildRiftTrainer/` as an unverified candidate preview, using a distinct `dist-pages/` artifact. It uses the two inputs in ADR 0009: a pinned 7.3i item artifact and a separately captured champion candidate whose patch context remains unknown; neither is a published `Snapshot` or verified gameplay data.

## Documentation

- [`CONTEXT.md`](./CONTEXT.md): domain vocabulary.
- [`docs/specs/002-individual-build-constructor-mvp.md`](./docs/specs/002-individual-build-constructor-mvp.md): accepted MVP functional specification and acceptance scenarios.
- [`docs/architecture.md`](./docs/architecture.md): accepted architecture and system limits.
- [`docs/data-model.md`](./docs/data-model.md): patch, timeline, snapshot and publication data model.
- [`docs/roadmap.md`](./docs/roadmap.md): delivery phases and exit criteria.
- [`docs/sdd/README.md`](./docs/sdd/README.md): index of detailed system design documents (SDD), including application boundaries, persistence and import operations.
- [`docs/OPEN-DECISIONS.md`](./docs/OPEN-DECISIONS.md): resolved product-decision register.
- [`docs/source-register.md`](./docs/source-register.md): accepted and excluded source roles.
- [`docs/adr/0001-scope-and-data-provenance.md`](./docs/adr/0001-scope-and-data-provenance.md): decisions on scope and provenance.
- [`docs/adr/0002-static-typed-mvp-and-verified-snapshots.md`](./docs/adr/0002-static-typed-mvp-and-verified-snapshots.md): accepted technical and publication architecture.
- [`docs/adr/0005-local-candidate-build-efficiency-lab.md`](./docs/adr/0005-local-candidate-build-efficiency-lab.md): candidate-demo use cases, language boundary, and verified-snapshot publication limits.
- [`docs/adr/0007-frozen-patch-7-3b-source-build-maker.md`](./docs/adr/0007-frozen-patch-7-3b-source-build-maker.md): exact frozen source contract for the current local builder.
- [`docs/adr/0009-patch-7-3i-candidate-preview.md`](./docs/adr/0009-patch-7-3i-candidate-preview.md): separate item and champion inputs for the current unverified preview.
- [`docs/migrations/001-replace-invalid-catalog.md`](./docs/migrations/001-replace-invalid-catalog.md): required legacy-catalog replacement.

## Install, run, test, and build

Install dependencies:

```bash
npm install
```

Run the production-shaped public route (it is expected to show the blocked-publication screen):

```bash
npm run dev
# Open http://127.0.0.1:5173/
```

Run the local constructor demo explicitly:

```bash
npm run dev:demo
# Open http://127.0.0.1:5173/demo.html
```

`dev` and `dev:demo` use the same local Vite server; `/` is the fail-closed verified-snapshot application, while `/demo.html` is the separate candidate-data entry point. The constructor is also published as an unverified candidate preview on GitHub Pages; this does not change the snapshot gate. The demo is Spanish-first: its labels, warnings, status messages, and constructor flow are in Spanish. Canonical IDs, patch identifiers, formulas, and source values remain language-independent. The published Pages preview is usable but explicitly unverified; its candidate presentation is not the verified-snapshot application.

The Vite build produces three isolated artifacts: `dist/` is the fail-closed verified-snapshot application; `dist-demo/` keeps the local `/demo.html` candidate entry; and `dist-pages/` contains the same candidate constructor as `index.html` with `/WildRiftTrainer/`-prefixed resources for GitHub Pages. The Pages artifact includes only bundled constructor resources and the exact blocked publication manifest, never operator files, raw data, validation reports, or snapshot payloads. The verified application in `dist/` never contains demo entries, candidate identifiers or hashes, or DraftComparison code. `vercel.json` still maps `/demo` to the explicit local demo entry. `scripts/packaging-contract.mjs` defines all three file sets; `scripts/check-packaging.mjs` checks isolation and preview routes.

Run the tests and static checks:

```bash
npm test
npm run typecheck
npm run check
```

Build the application:

```bash
npm run build
npm run build:pages
```

The same verification sequence used for a local implementation check is therefore:

```bash
npm test && npm run typecheck && npm run check && npm run build
```

## Current 7.3i candidate preview

1. Run `npm run dev:demo` and open `http://127.0.0.1:5173/demo.html`.
2. Select a champion, search the item catalog, and add/remove/reorder items. The build panel updates source cost and champion base + supported unconditional item stat totals immediately.
3. Item amount/formula values are shown exactly as source reference evidence and are not executed or used to fabricate a multiplier. Conditional, formula/reference, unstable and unmapped stat rows remain visible but do not enter totals.
4. Champion base and growth fields come from the captured ChampionDataWR module; growth is shown but not applied at a guessed level. Cached item, champion, and stat artwork is bundled in the local and Pages candidate-preview artifacts with source/hash provenance; it is not included in the verified-snapshot application and is not a public asset clearance or distribution claim.
5. The builder visibly labels item data `7.3i` as candidate/unverified and separately identifies application version `0.3.0`. Champion values have no asserted patch. Both source pins and their limitations are disclosed; no historical fields are used as fallback. It makes no runtime data/image requests; `public/data/publication-manifest.json` remains blocked. The candidate preview is available at `https://stockfix.github.io/WildRiftTrainer/` after the Pages workflow deploys `main`.

The immutable 7.3i item source is `_data/items_7_3i.yml` at revision `557295e67e9627bb63eb1cd34dc34e2c26acfd63`, captured `2026-12-28T12:08:40.755Z`, 95,253 bytes, SHA-256 `be43ffbd83a35d78f30e318bb1c191b9576b63643a4832039178ebcafdc458b5`. Raw capture is local-only at `operator/raw/items_7_3i.yml`; `src/data/demo-items-7-3i-candidates.json` is generated by `npm run import:items-7-3i`, which verifies exact bytes and hash first. The earlier 7.3b artifact remains historical only and contributes no fallback fields.

The champion capture is `operator/raw/champion-data-wr-7-3i.lua`, captured `2026-12-28T12:08:40.985Z`, 229,726 bytes, SHA-256 `a8324ae0fa2ab72f33d4f8ded15880f991fb59959ec76bbecdfc2520673652d3`; the normalized candidate output is `operator/candidates/champion-wiki-candidates-7-3i.json`. It has no asserted patch; neither champion values nor item records are claimed to be Riot-verified. Riot's separately captured champion listing checks canonical names only.

## Historical pre-7.3b demo notes (superseded)

1. Start `npm run dev:demo` and open `http://127.0.0.1:5173/demo.html`.
2. Select a champion and role in the Spanish constructor. The level selector is intentionally absent: purchase positions use the visible demo approximation 1, 3, 6, 9, 12, 15, with position 6+ clamped to 15. Innate growth uses the reviewed candidate formula documented in `docs/adr/0006-reviewed-candidate-growth-formula.md` and retains fractional precision internally.
3. Search the item catalog and click an item to add a direct, full-cost purchase. The timeline and cumulative gold update immediately; the inventory enforces six slots and one boot line.
4. Select a timeline event to inspect separate innate-champion, cumulative-item, supported-passive, conditional/unavailable, and total-effective channels in the current-build panel. Timeline cards intentionally show only the item image and spend; standalone/marginal/cumulative explicit-stat efficiency remains in the dedicated summary. The candidate Patch 7.3 stat-price table is recomputed from normalized keys and visibly labelled candidate; unpriced attributes remain partial/unavailable and no copied `amount` is used.
5. Changing champion preserves the current item timeline and inventory. Use `Recalcular valores` for an explicit derived-value refresh; `Vaciar build` is the separate, explicit clear action.
6. When Senna or Thresh is selected, edit the explicit Mist/souls input. Senna uses the Patch 7.3 candidate delta of 10% critical chance per 20 Mist; Thresh exposes only +2 AP/+2 armor per Soul. Bard shows an explicit unavailable state because the candidate numeric sources conflict. Passive values are separate from innate/item stats and raw efficiency.
7. Use the accessible Spanish category controls and search field to filter the catalog. User-facing groups are exactly `Botas`, `Daño mágico`, `Daño físico`, and `Defensa`; source support items, including Spectral Sickle, map deterministically to `Defensa` and remain directly purchasable by any champion. The initial view shows six matches; `Mostrar todos` expands the matching set and `Mostrar solo seis` minimizes it again.
8. Item candidates retain their source `assetUrl` only as provenance; runtime demo cards and timeline entries use the checked-in local `/assets/item-placeholder.svg`, with alt text and a local fallback if loading fails. Timeline entries can be dragged or moved with the keyboard-accessible `Subir`/`Bajar` controls, removed, or replaced at their exact position; replacement rejects already-used IDs and replays the build. The selected step shows standalone, marginal, and cumulative efficiency detail: known subtotal, known-minimum percentage, publication-safe coverage, candidate-derived coverage, partial interval bounds and unresolved dependencies, and each priced, derived-candidate, unpriced, excluded, unknown, or conflict stat contribution.
9. Visible gameplay/stat values are rendered with ceiling-to-integer formatting and units; internal candidate calculations retain their precise values. Champion growth deltas remain candidate evidence, and the deterministic non-linear formula is explicitly candidate-only rather than official patch verification. A future patch review can replace the isolated seam in `src/demo-stats.ts` without changing item, passive, or efficiency aggregation.

10. En el panel `DraftComparison · demo local`, usa los botones A/B del catálogo para construir dos timelines independientes. Selecciona un `Prefix N of M` por lado, revisa inventario, gasto, estadísticas efectivas y estado de cobertura, y lee `difference` como B − A solo cuando ambos prefijos y la evidencia sean comparables. Los rechazos conservan el borrador original y el otro lado; la eficiencia bruta no equivale a idoneidad de la build.

The frozen item envelope preserves 243 source records; the current picker exposes only the explicit completed-candidate allowlist: exact source categories `BOOTS`, `PHYSICAL DAMAGE ITEMS`, `MAGIC DAMAGE ITEMS`, `SUPPORT ITEMS`, `DEFENSE ITEMS`, and `ACTIVE ITEMS`, excluding `BASIC ITEMS`, `MID TIER ITEMS`, and every item with evaluated variants. The picker filters the complete allowlist before its 40-result display cap and reports full matches separately from shown results. `Locally complete` means one boots candidate plus five unique allowlisted completed candidates in six slots only; it does not validate recipes, game-time purchase legality, or gameplay optimality. It is not a verified public build or patch snapshot. Each source item preserves tokenized `sourceCategories[]` alongside the raw combined category; presentation precedence is Boots, Physical Damage, Magic Damage, then Defense, so combined labels do not silently become Defense. The allowlist preserves support starters with empty priced-stat maps (including Spectral Sickle) because their passive value is explicitly unpriced. Item observations retain separate `baseStats`, `permanentPassives`, `conditionalPassives`, and `evaluatedVariants` channels; the 152 passive observations and four unknown `Ultimate Ability Haste` observations remain candidate evidence and are not monetized as `abilityHaste`. It does not infer `buildsFrom` or `buildsInto`: recipe trees are unavailable, so only directly purchasable completed candidates are supported. All equipped candidates remain available to every champion in this local demo; role restrictions are not inferred. No runtime request is made to a gameplay-data source; the demo imports the checked-in JSON artifacts. External links in the provenance panel are contextual source references, not runtime data dependencies.

## Candidate data and provenance

Every demo record remains labelled `candidate` and includes patch/provenance context:

- Champion candidates: `operator/candidates/champion-wiki-candidates.json`, source ID `league-wiki-wild-rift-champion-data`, captured from [the Wild Rift champion-data module](https://wiki.leagueoflegends.com/en-us/Module:ChampionDataWR/data?action=raw). The frozen raw capture is identified by SHA-256 `165dfb99da66ca40ddc0dccaf8dcde77d5132cb9747708741b44988826939ca2`; its patch is intentionally not declared and its growth formula remains unknown.
- Item candidates: `operator/candidates/items_7_3.json`, source ID `changchiyou-wildrift-gold-efficiency-items-7.3`, captured from [the pinned Patch 7.3 item artifact](https://raw.githubusercontent.com/changchiyou/wildrift-gold-efficiency/afe82ba7168ae2d049a1ac6e8b60a2f6fae2524d/_data/items_7_3.yml) at revision `afe82ba7168ae2d049a1ac6e8b60a2f6fae2524d`. The frozen raw capture hash is `ffa236dfe9fe514e2956cdabe2637efe21deae94fc0a3e0ec9f891670cc0c57e`. The importer retains source `amount` and `formula` as candidate reference fields, tokenizes source categories, and preserves observation channels including unknown passive labels; it does not treat either reference field as verified or use conditional passive entries as unconditional stats.
- Senna's local candidate mechanic contract uses the official [Wild Rift Patch Notes 7.3](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/) delta captured at `2026-09-28T10:01:31+00:00`, combined with separately captured candidate baseline context; the complete formula remains candidate/unverified. Thresh is limited to permanent +2 AP/+2 armor per explicit Soul. Bard's numeric output is unavailable because retrieved candidate formulas conflict.
- `Wild Rift Core Patch 7.3` is shown only as editorial context in the demo. It is not a canonical gameplay source and does not independently verify the candidate records.
- `operator/raw/stats_7_3.yml` is normalized into `src/data/demo-gold-values.ts` with candidate provenance, per-stat priced/derived-candidate/partial-interval/excluded/unpriced/unknown/conflict coverage (unknown and unpriced are disjoint; the current observed catalog has two unknown stats and zero unpriced stats), and recomputed values. Frozen Rift Deck isolators are stored in `src/data/riftdeck-items.json` with capture metadata and are imported only by the candidate demo; the source has unknown licensing and no patch declaration. Clean Patch 7.3 candidate isolators cover armor penetration, armor-penetration percentage, and movement-speed percentage. Forbidden Idol heal/shield strength is reachable as a `0–200/3` partial interval because `manaRegenerationPercent` is unresolved; its bounds stay out of numeric gold values, stat values, known subtotals, and efficiency percentages. Mercury's Treads tenacity remains an explicit negative-residual conflict and receives no value. Derived values enter the demo efficiency map only with an explicit derivation chain, semantic mapping, source item, formula, and confidence, and remain candidate-only; excluded reference prices are not subtracted and their stats remain visible as excluded contributions. The demo passes these candidate values to the deterministic efficiency pipeline, but never presents them as verified publication data; unresolved fields remain partial, interval, conflict, or unavailable and passive values are outside raw efficiency.

These sources are contextual, community/third-party candidate inputs. They are not presented as official Riot verification, and the repository does not grant or assume a redistribution licence merely because a source is publicly accessible. Champion totals retain candidate base/growth deltas and use only the separately documented candidate growth equation; supported Senna/Thresh passive deltas remain separate, while conditional item passives/actives and recipe trees remain unavailable rather than inferred.

## Sources intentionally not integrated

The implementation does not integrate WildRiftTools, RiftGG, `iArmanKarimi/wildrift-champions-api`, Leaguepedia/Fandom Cargo PC tables, automated League Wiki capture, Tencent CN telemetry, or any audited third-party runtime/browser fetch. They remain cross-check, research, or rights-gated inputs only. No inferred recipes, uncleared remote assets, mutable `main` URLs, credentials, scraping, or deployment are part of this change. Remaining QA gaps are first-party verification of champion growth formulas, complete item/recipe semantics, asset licensing, and approval of any future public snapshot; see [`docs/adr/0004-evidence-backed-source-boundaries.md`](./docs/adr/0004-evidence-backed-source-boundaries.md).

## Save and share limitations

The demo has no account, backend, cloud save, or cross-device storage. The A/B lab autosaves a schema-validated canonical payload to browser `localStorage` under `wildrift-trainer:candidate-demo:patch-7.3:draft-comparison:v4`, adds it to the `draft` URL parameter, and reports clipboard failure without claiming that the copy succeeded. Schema version 4 stores only the selected side, independent A/B ordered item IDs, selected prefixes, explicit position-indexed passive checkpoints, champion/role/context metadata, rules metadata, and the `sha256`/`snapshot-identity-v1` descriptor. It never stores projections, numeric results, catalogs, gold maps, or candidate provenance that can be recomputed from the verified local snapshot. Canonical JSON is UTF-8 and key-sorted before base64url encoding; the JSON payload is capped at 8,192 bytes and the encoded URL value at 12,000 characters.

Restore validates the discriminated schema, context carriers, legal timeline replay, checkpoint positions, and snapshot identity before rebuilding projections. Unknown schemas, legacy payloads, malformed/oversized data, duplicate or illegal IDs, non-finite numbers, conflicting contexts, and tampered descriptors fail closed as `share-integrity-mismatch` or `restore-unavailable`; the current in-memory comparison is retained. Every accepted A/B edit and selection change is autosaved only after a verified storage readback. Browser storage or clipboard permissions can be unavailable; the prepared URL remains the portable fallback. This is local/demo state, not production persistence.

## Publication remains blocked

The checked-in `public/data/publication-manifest.json` remains blocked with no active patch. The demo does not weaken that gate: `src/App.tsx` and `src/application/publication.ts` continue to reject a non-published manifest, and candidate JSON is imported only by `demo.html`/`src/DemoApp.tsx`.

The offline operator scaffolding is fail-closed. A real, complete candidate must be validated, explicitly approved, and then published only when provenance is verified:

```bash
npm run operator -- validate candidate.json report.json
npm run operator -- approve report.json approval.json operator-id "review reason"
npm run operator -- publish candidate.json approval.json public/data/publication-manifest.json
```

These are operator workflow templates, not commands that publish the bundled demo files. Validation writes a report; approval requires a valid report with no warnings; publication checks the approval hash and verified provenance before writing a content-addressed snapshot and rotating the manifest. No candidate becomes public through the demo, and no candidate is public until this publication gate succeeds.

The Patch 7.3 demo is not an accepted data release and must not be deployed as the MVP.

## Product principles

1. Always show the patch and update date of each data.
2. Separate observed data, derived data and recommendations.
3. Do not present a build as universally optimal: the result depends on the patch, the sample and the context.
4. Keep the MVP deterministic and auditable before adding AI.
5. Do not treat public accessibility or attribution as a reuse licence.
6. Do not build overlay or automation functions within the game without reviewing the applicable policies and obtaining a clear technical and legal basis.
