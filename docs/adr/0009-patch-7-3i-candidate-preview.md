# ADR 0009: Patch 7.3i unverified candidate preview inputs

- Status: accepted for local and GitHub Pages candidate preview only
- Date: 2026-12-28
- Supersedes: ADR 0007 only for the active constructor's two input artifacts; ADR 0007 and its 7.3b pins remain historical

## Context and decision

The active candidate constructor imports two separately labelled source artifacts. This does not accept or verify any gameplay field, and does not change the verified-snapshot publication gate.

### Items

- Source: `https://raw.githubusercontent.com/changchiyou/wildrift-gold-efficiency/557295e67e9627bb63eb1cd34dc34e2c26acfd63/_data/items_7_3i.yml`
- Upstream revision: `557295e67e9627bb63eb1cd34dc34e2c26acfd63`
- Capture: `2026-12-28T12:08:40.755Z`, 95,253 bytes, SHA-256 `be43ffbd83a35d78f30e318bb1c191b9576b63643a4832039178ebcafdc458b5`
- Local-only raw input: `operator/raw/items_7_3i.yml`; normalized artifact: `src/data/demo-items-7-3i-candidates.json`
- Import command: `npm run import:items-7-3i`; verifies byte count and hash before writing and preserves all 243 source rows.

The upstream repository excludes passive-only changes under its stats-only classification. The UI states that these changes and effects are absent and unverified, including passive-only healing such as Radiant Virtue's Guiding Light and damage redirection such as Knight's Vow's Sacrifice. Source values stay candidate/unverified, and existing completed-item eligibility alone controls selection. No fallback from 7.3b is permitted.

The preview visibly attributes item candidates to changchiyou and repository contributors with the upstream MIT notice, and champion candidates to League of Legends Wiki contributors with its applicable CC BY-SA notice. These notices identify terms and attribution only; they do not expand candidate-only permission or clear unrelated gameplay data or art.

### Champions

- Source: `https://wiki.leagueoflegends.com/en-us/Module:ChampionDataWR/data?action=raw`
- Capture: `2026-12-28T12:08:40.985Z`, 229,726 bytes, SHA-256 `a8324ae0fa2ab72f33d4f8ded15880f991fb59959ec76bbecdfc2520673652d3`
- Revision: `artifact-sha256:a8324ae0fa2ab72f33d4f8ded15880f991fb59959ec76bbecdfc2520673652d3`
- Local-only raw input: `operator/raw/champion-data-wr-7-3i.lua`; normalized output: `operator/candidates/champion-wiki-candidates-7-3i.json`
- Roster identity check: captured Riot listing `operator/candidates/official-roster-7-3i.json`, 144 canonical names. It is used only for exact normalized-name matching and is not stat approval or proof of patch context.

Champion `provenance.patchId` remains null. Import requires no unmatched or missing names and records all parsed fields only as candidate data.

## Preview and publication boundary

The demo and Pages constructor mount only these two normalized inputs. The UI identifies patch 7.3i as the item dataset context and app version 0.3.0 separately. It displays each source ID, capture time, revision and digest, and discloses the independent, unknown champion-stat patch context and item-source limitations. Missing or unsupported fields remain unavailable; no historical values are merged. `Datos candidatos · sin verificar` remains visible.

The 7.3b captures remain immutable history. The `dist/` verified application must contain none of these candidate artifacts, pins or markers. The checked-in publication manifest remains blocked. This decision does not clear unrelated gameplay data, source content or third-party art for redistribution; existing local presentation assets remain separately bounded.
