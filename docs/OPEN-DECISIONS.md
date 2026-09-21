# Wild Rift Trainer — Open Decisions

- **Status:** closed
- **Owner:** Ivan
- **Last reviewed:** 2026-09-21
- **Accepted specification:** [Spec 002](./specs/002-individual-build-constructor-mvp.md)
- **Purpose:** preserve the resolved product-decision register and its original questionnaire.

## Resolved decision register

- **D-001 — DECIDED:** The first valuable workflow is champion and role selection followed by a legal purchase-by-purchase build timeline with cost, stat, efficiency, effect, and fit explanations.
- **D-002 — DECIDED:** Users author against the active patch and may replay against the immediately previous patch. Older immutable snapshots remain archived for audit.
- **D-003 — DECIDED:** Riot first-party material leads the verified field pipeline. Wiki champion data and Wild Rift Gold Efficiency may seed private candidates but are never unquestioned authorities. CommunityDragon PC data is excluded.
- **D-004 — DEFERRED:** Public real statistics are omitted until a source has a documented reuse basis and sufficient patch, role, rank, region, and sample semantics. Uncleared China-server data may exist only as a private non-distributed research fixture.
- **D-005 — DECIDED:** One manually invoked guided command prepares or resumes a patch candidate, validates it, and requests explicit audited approval before atomic publication.
- **D-006 — DECIDED:** Headline gold efficiency contains only explicit unconditional stats. Passive, active, stateful, and qualitative contributions remain separate.
- **D-007 — DECIDED:** The planner evaluates every legal purchase and state checkpoint, including standalone, marginal, and cumulative efficiency, nominal/effective stat deltas, measurable effects, and warnings.
- **D-008 — DECIDED:** Champion profiles require verified base stats, growth rules, role, resource type, level, and explicit form state. Full kit simulation is deferred.
- **D-009 — DECIDED:** Approved official Riot assets are stored as reviewed snapshots under the current noncommercial fan policy. Missing or uncleared images use placeholders; runtime third-party hotlinks are forbidden.
- **D-010 — DECIDED:** Every published field and asset requires a documented source and reuse basis. Riot's required non-endorsement notice is displayed, and monetization triggers a new legal review.
- **D-011 — DECIDED:** The static MVP targets Vercel from the private repository, with preview deployments and validated production deployment from `main`.
- **D-012 — DECIDED:** The implementation baseline is React, TypeScript, and Vite, with a Node.js/TypeScript operator CLI and no public backend or database.
- **D-013 — DECIDED:** The initial UI is Spanish. Canonical IDs, formulas, and source values remain language-independent.
- **D-014 — DECIDED:** The MVP has no accounts. Builds autosave locally and use schema-validated versioned share URLs.
- **D-015 — DEFERRED:** Automatic alternatives, threat-based recommendations, 5v5 analysis, OCR, runes, VIP packaging, and overlays are outside the MVP. Mechanical-fit explanations are permitted but do not recommend a purchase.

Deferred decisions may reopen only when their stated prerequisite is satisfied. They must not become implementation assumptions.

## How to use this document

Use the resolved register above and Spec 002 for implementation. The questionnaire below is retained as historical context. Empty original answer boxes are intentional: the accepted answers live only in the resolved register and must not be reconstructed by filling those boxes later.

The current repository already contains a static catalog snapshot and a build-planner shell. The catalog is not a live statistics product yet.

## Legacy baseline at questionnaire creation

- Repository: `StockFix/WildRiftTrainer`.
- Repository visibility: private.
- Public GitHub Pages deployment: disabled.
- Current implementation at that time: dependency-free static prototype.
- Catalog snapshot: patch `7.2e`, captured `2026-09-20`.
- Catalog size: 241 claimed champion records and 238 item records.
- Champion data/assets: invalid PC League/Jade CommunityDragon snapshot and icon URLs.
- Item/economy data: Wild Rift Gold Efficiency `items_7_2e.yml` plus asset mappings.
- Publication status: non-publishable legacy prototype.
- Not yet authoritative: win rates, build popularity, tier lists, counters and recommendations.

## Historical questionnaire

### D-001 — Product audience and first valuable workflow

**Question:** What should a player be able to accomplish first?

- [ ] `OPEN` — Browse champions and items.
- [ ] `OPEN` — Compare item value and gold efficiency.
- [ ] `OPEN` — Build a six-item loadout and calculate stats.
- [ ] `OPEN` — Choose items for a known enemy composition.
- [ ] `OPEN` — Study real ranked builds and trends.
- [ ] `OPEN` — Other: ____________________

**Recommendation:** Make the first end-to-end workflow: select champion → choose role and level → assemble six items → inspect stats, cost and transparent gold efficiency. Add ranked trends only after their source is validated.

**Answer / rationale:**

> 

### D-002 — First supported patch strategy

**Question:** Should the product support only one patch initially or multiple historical patches?

- [ ] `OPEN` — One active patch only.
- [ ] `OPEN` — Active patch plus the previous patch.
- [ ] `OPEN` — Full historical snapshots from the beginning.
- [ ] `OPEN` — Other: ____________________

**Recommendation:** Keep `7.2e` as the first supported snapshot and add a new patch only when its complete catalog and provenance pass validation. Preserve old snapshots but do not mix them in a query.

**Answer / rationale:**

> 

### D-003 — Authority for static game data

**Question:** Which source should define champion and item facts when sources disagree?

- [ ] `OPEN` — CommunityDragon as the primary static-data source.
- [ ] `OPEN` — Riot-published material where available, CommunityDragon as the asset/data adapter.
- [ ] `OPEN` — Wild Rift Gold Efficiency as the item authority.
- [ ] `OPEN` — Manual reviewed data owned by this repository.
- [ ] `OPEN` — Other: ____________________

**Recommendation:** Use one canonical source per field. Treat CommunityDragon as the structured game-data source, Gold Efficiency as an independent item/economy reference, and store conflicts instead of silently choosing a value.

**Answer / rationale:**

> 

### D-004 — Source for real statistics

**Question:** Which source can provide ranked champion/build statistics with enough context for publication?

- [ ] `OPEN` — statsWR adapter.
- [ ] `OPEN` — Wild Rift Meta snapshots.
- [ ] `OPEN` — A manually supplied dataset.
- [ ] `OPEN` — Several sources, kept as separate datasets.
- [ ] `OPEN` — Do not add statistics yet.
- [ ] `OPEN` — Other: ____________________

**Required fields before publication:** patch, capture date, region, rank/range, role, mode, games, wins, source, collection method and validation status.

**Recommendation:** Start with one source and keep alternative sources separate. Never average or merge rows unless their definitions are proven compatible.

**Answer / rationale:**

> 

### D-005 — Data refresh ownership

**Question:** How should a new patch enter the product?

- [ ] `OPEN` — Manual command run and review.
- [ ] `OPEN` — Scheduled import creates a draft; human approval publishes it.
- [ ] `OPEN` — Fully automated publication.
- [ ] `OPEN` — Other: ____________________

**Recommendation:** Scheduled or manual extraction followed by mandatory validation and human approval. A source failure must leave the last approved snapshot available.

**Answer / rationale:**

> 

### D-006 — Gold efficiency semantics

**Question:** Which values belong in the headline efficiency number?

- [ ] `OPEN` — Explicit stats only.
- [ ] `OPEN` — Explicit stats plus approved quantitative passives.
- [ ] `OPEN` — A separate raw-efficiency number and a contextual score.
- [ ] `OPEN` — Other: ____________________

**Recommendation:** Keep raw explicit-stat efficiency separate from contextual effectiveness. Never assign an arbitrary gold value to a passive or active effect.

**Answer / rationale:**

> 

### D-007 — Build planner depth

**Question:** What should the planner calculate in the next implementation slice?

- [ ] `OPEN` — Cost and ordered item list only.
- [ ] `OPEN` — Cost plus aggregate explicit stats.
- [ ] `OPEN` — Cost, stats and level scaling for the selected champion.
- [ ] `OPEN` — Complete item/passive simulation.
- [ ] `OPEN` — Other: ____________________

**Recommendation:** Implement cost, ordered items, aggregate explicit stats and a visible breakdown first. Add passive simulation only through versioned, tested rules.

**Answer / rationale:**

> 

### D-008 — Champion model scope

**Question:** Which champion facts are needed before build calculations become useful?

- [ ] `OPEN` — Name, roles and icon only.
- [ ] `OPEN` — Base stats and per-level scaling.
- [ ] `OPEN` — Abilities, ratios and damage tags.
- [ ] `OPEN` — Full patch-versioned kit simulation.
- [ ] `OPEN` — Other: ____________________

**Recommendation:** Add base stats and per-level scaling first; keep ability simulation out of the first calculator unless a reliable patch-versioned source is available.

**Answer / rationale:**

> 

### D-009 — Item asset hosting

**Question:** Where should icons be served from?

- [ ] `OPEN` — Keep CommunityDragon and source CDNs.
- [ ] `OPEN` — Cache assets in the repository.
- [ ] `OPEN` — Cache assets in object storage.
- [ ] `OPEN` — Other: ____________________

**Recommendation:** Keep CDN references while validating reliability and usage conditions. Add a controlled cache only when failures or legal/availability requirements justify it.

**Answer / rationale:**

> 

### D-010 — Licensing and attribution

**Question:** What redistribution policy should the project follow for game data, icons and third-party datasets?

- [ ] `OPEN` — Use links only and do not redistribute binary assets.
- [ ] `OPEN` — Redistribute selected assets after reviewing each source's terms.
- [ ] `OPEN` — Obtain explicit permission before asset mirroring.
- [ ] `OPEN` — Other: ____________________

**Recommendation:** Keep source attribution next to each dataset, avoid claiming official status, and perform a terms review before vendoring or mirroring assets.

**Answer / rationale:**

> 

### D-011 — Deployment target

**Question:** Where should the first usable deployment live?

- [ ] `OPEN` — Remain local/private for now.
- [ ] `OPEN` — GitHub Pages after making the repository public.
- [ ] `OPEN` — Vercel with a private repository.
- [ ] `OPEN` — Another free static host: ____________________

**Recommendation:** Keep the repository private until the product and asset policy are settled. Use Vercel or another private-repository-compatible host only when a deployment is needed.

**Answer / rationale:**

> 

### D-012 — Frontend technology

**Question:** Should the dependency-free static frontend remain the implementation baseline?

- [ ] `OPEN` — Keep vanilla HTML/CSS/JavaScript.
- [ ] `OPEN` — Move to a small Vite application.
- [ ] `OPEN` — Move to React or another component framework.
- [ ] `OPEN` — Other: ____________________

**Recommendation:** Keep the current static baseline until component reuse, routing or state complexity makes a framework pay for itself. Do not add a build tool only for styling.

**Answer / rationale:**

> 

### D-013 — Localization

**Question:** Which languages must the first user interface support?

- [ ] `OPEN` — English only.
- [ ] `OPEN` — Spanish and English.
- [ ] `OPEN` — Spanish, English and source locales.
- [ ] `OPEN` — Other: ____________________

**Recommendation:** Keep stable IDs independent of language and add localized labels as versioned fields. Do not translate IDs, source values or formulas.

**Answer / rationale:**

> 

### D-014 — Accounts and persistence

**Question:** Should users be able to save builds across devices?

- [ ] `OPEN` — No accounts; URL/local browser state only.
- [ ] `OPEN` — Anonymous server-side saved builds.
- [ ] `OPEN` — User accounts and cloud saves.
- [ ] `OPEN` — Other: ____________________

**Recommendation:** Use URL/local browser state first. Add a backend only when cross-device persistence is a demonstrated requirement.

**Answer / rationale:**

> 

### D-015 — Future recommendation boundary

**Question:** What is the acceptable recommendation scope?

- [ ] `OPEN` — Explainable item alternatives only.
- [ ] `OPEN` — Threat-based recommendations from manually confirmed inputs.
- [ ] `OPEN` — Screenshot-assisted post-game analysis.
- [ ] `OPEN` — Real-time coaching or overlay.
- [ ] `OPEN` — Other: ____________________

**Recommendation:** Implement explainable, patch-versioned alternatives from confirmed inputs. Keep real-time overlay and in-game automation out of scope until a separate policy, security and architecture decision exists.

**Answer / rationale:**

> 

## Suggested implementation order after answers

1. Lock the canonical data-source and patch policy.
2. Implement the next patch snapshot importer and validation report.
3. Complete the build planner with champion level, explicit stats and deterministic breakdowns.
4. Add real statistics as a separate, provenance-rich read model.
5. Add rankings and tier lists only after the statistical context contract is tested.
6. Revisit asset hosting, localization, persistence and deployment.

## Completion criteria

This questionnaire is complete when every decision has either:

- one selected option and a written rationale; or
- an explicit `deferred` status with an owner and a condition for revisiting it.

An unanswered decision must not be silently converted into an implementation assumption.
