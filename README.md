# Wild Rift Trainer

Wild Rift Trainer is a patch-aware build constructor for *League of Legends: Wild Rift*.

The accepted MVP guides a player through legal purchases and state checkpoints, explains cost and explicit-stat efficiency, shows champion stat changes, and replays the same timeline against the previous patch. Public statistics, automatic recommendations, OCR, 5v5 analysis, and runes are deferred.

## Current state and boundaries

The public application reads only `public/data/publication-manifest.json` and content-addressed snapshots. The checked-in manifest is intentionally `blocked` (`activePatchId: null`) because no complete, independently verified Wild Rift snapshot has been approved. The public route therefore fails closed; it does not import the demo, the old `data/catalog.json`, or `src/data/development-snapshot.ts`.

For interface and domain testing while publication is blocked, the repository contains a separate, explicitly labelled local demo at `demo.html`. It reads the Patch 7.3 candidate artifacts bundled in `operator/candidates/`, exposes completed items only, and never represents those candidates as a published `Snapshot` or verified gameplay data. This demo is not a release and must not be used to imply official data status.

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

`dev` and `dev:demo` use the same local Vite server; `/` is the fail-closed public application, while `/demo.html` is the separate candidate-data entry point. The demo is Spanish-first: its labels, warnings, status messages, and constructor flow are in Spanish. Canonical IDs, patch identifiers, formulas, and source values remain language-independent.

The Vite build is multi-entry: `dist/index.html` is the public fail-closed entry and `dist/demo.html` is the explicitly separate candidate demo entry. `vercel.json` maps `/demo` to the latter without changing the public manifest gate. This packaging is suitable for a later, deliberate demo preview decision; it is not evidence that production deployment is safe while candidate data remains bundled in the demo entry.

Run the tests and static checks:

```bash
npm test
npm run typecheck
npm run check
```

Build the application:

```bash
npm run build
```

The same verification sequence used for a local implementation check is therefore:

```bash
npm test && npm run typecheck && npm run check && npm run build
```

## Exercise the Patch 7.3 demo

1. Start `npm run dev:demo` and open `http://127.0.0.1:5173/demo.html`.
2. Select a champion and role in the Spanish constructor. The level selector is intentionally absent: purchase positions use the visible demo approximation 1, 6, 9, 12, 15, with position 6+ clamped to 15.
3. Search the item catalog and click an item to add a direct, full-cost purchase. The timeline and cumulative gold update immediately; the inventory enforces six slots and one boot line.
4. Select a timeline event to inspect separate innate-champion, cumulative-item, supported-passive, conditional/unavailable, and total-effective channels in the current-build panel. Timeline cards intentionally show only the item image and spend; standalone/marginal/cumulative explicit-stat efficiency remains in the dedicated summary. The candidate Patch 7.3 stat-price table is recomputed from normalized keys and visibly labelled candidate; unpriced attributes remain partial/unavailable and no copied `amount` is used.
5. Changing champion preserves the current item timeline and inventory. Use `Recalcular valores` for an explicit derived-value refresh; `Vaciar build` is the separate, explicit clear action.
6. When Senna or Thresh is selected, edit the explicit Mist/souls input. Senna uses the Patch 7.3 candidate delta of 10% critical chance per 20 Mist; Thresh exposes only +2 AP/+2 armor per Soul. Bard shows an explicit unavailable state because the candidate numeric sources conflict. Passive values are separate from innate/item stats and raw efficiency.
7. Use the accessible Spanish category controls and search field to filter the catalog. User-facing groups are exactly `Botas`, `Daño mágico`, `Daño físico`, and `Defensa`; source support items, including Spectral Sickle, map deterministically to `Defensa` and remain directly purchasable by any champion. The initial view shows six matches; `Mostrar todos` expands the matching set and `Mostrar solo seis` minimizes it again.
8. Item icons use the `assetUrl` declared by the Patch 7.3 candidate artifact directly in the browser, with alt text and a neutral fallback if loading fails. No image is downloaded or mirrored by the repository. Timeline entries can be dragged or moved with the keyboard-accessible `Subir`/`Bajar` controls; replay preserves identities and recalculates position levels and metrics. The selected step shows standalone, marginal, and cumulative efficiency detail: known subtotal, known-minimum percentage, coverage, and each priced, unpriced, or excluded stat contribution.
9. Visible gameplay/stat values are rendered with ceiling-to-integer formatting and units; internal candidate calculations retain their precise values. Champion growth currently uses the isolated linear candidate seam in `src/demo-stats.ts`; replacing it with a verified patch-specific formula does not require changing item, passive, or efficiency aggregation.

The bundled candidate envelopes currently contain 142 champion records with roles, 243 source item records, and completed candidates admitted to the demo's allowlist. The allowlist excludes `BASIC ITEMS`, `MID TIER ITEMS`, and evaluated forms, but preserves support starters with empty priced-stat maps (including Spectral Sickle) because their passive value is explicitly unpriced. Source categories map to the four demo groups listed above. It does not infer `buildsFrom` or `buildsInto`: recipe trees are unavailable, so only directly purchasable completed candidates are supported. All equipped candidates remain available to every champion in this local demo; role restrictions are not inferred. No runtime request is made to a gameplay-data source; the demo imports the checked-in JSON artifacts. External links in the provenance panel are contextual source references, not runtime data dependencies.

## Candidate data and provenance

Every demo record remains labelled `candidate` and includes patch/provenance context:

- Champion candidates: `operator/candidates/champion-wiki-candidates.json`, source ID `league-wiki-wild-rift-champion-data`, captured from [the Wild Rift champion-data module](https://wiki.leagueoflegends.com/en-us/Module:ChampionDataWR/data?action=raw).
- Item candidates: `operator/candidates/items_7_3.json`, source ID `changchiyou-wildrift-gold-efficiency-items-7.3`, captured from [the Patch 7.3 item artifact](https://raw.githubusercontent.com/changchiyou/wildrift-gold-efficiency/main/_data/items_7_3.yml). The importer retains source `amount` and `formula` as candidate reference fields; it does not treat either as verified or use conditional passive entries as unconditional stats.
- Senna's local candidate mechanic contract uses the official [Wild Rift Patch Notes 7.3](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/) delta captured at `2026-09-28T10:01:31+00:00`, combined with separately captured candidate baseline context; the complete formula remains candidate/unverified. Thresh is limited to permanent +2 AP/+2 armor per explicit Soul. Bard's numeric output is unavailable because retrieved candidate formulas conflict.
- `Wild Rift Core Patch 7.3` is shown only as editorial context in the demo. It is not a canonical gameplay source and does not independently verify the candidate records.
- `operator/raw/stats_7_3.yml` is normalized into `src/data/demo-gold-values.ts` with candidate provenance, per-stat priced/excluded/unpriced coverage, and recomputed values. Only `priced` entries enter the efficiency input map; excluded reference prices remain provenance and their stats remain visible as excluded contributions. The demo passes these candidate values to the deterministic efficiency pipeline, but never presents them as verified publication data; excluded/unpriced fields remain partial or unavailable and passive values are outside raw efficiency.

These sources are contextual, community/third-party candidate inputs. They are not presented as official Riot verification, and the repository does not grant or assume a redistribution licence merely because a source is publicly accessible. Champion totals use the candidate base/growth fields with the documented linear-growth demo assumption; supported Senna/Thresh passive deltas remain separate, while conditional item passives/actives and recipe trees remain unavailable rather than inferred.

## Save and share limitations

The demo has no account, backend, cloud save, or cross-device storage. `Guardar / compartir` writes a schema-validated canonical payload to browser `localStorage` under `wildrift-trainer:candidate-demo:patch-7.3:v2`, adds it to the `build` URL parameter, and attempts to copy the URL to the clipboard. Schema version 3 stores the selected champion, role, inferred timeline model, explicit position checkpoints, selected categories, passive state, patch/dataset identity, rules version, and ordered item IDs—not derived stats or a published snapshot. Browser storage or clipboard permissions can be unavailable; the URL is the portable fallback.

Reloading the final demo accepts only schema version 3 payloads whose mode is `candidate-demo`, dataset ID is `candidate-demo:patch-7.3:v2`, rules version is `candidate-completed-items-only-v2`, timeline model is `purchase-position-level-v1`, and patch is `7.3`. A future candidate artifact or rules change can therefore make an old demo URL incompatible. This is local/demo state, not production persistence.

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
