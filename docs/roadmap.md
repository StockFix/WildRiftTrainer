# Accepted MVP roadmap

## Phase 0: documentation foundation

- MVP functional specification.
- Domain vocabulary.
- Architecture and data model.
- Scope and data-provenance ADR.
- Detailed SDDs for data, calculations, UX, sources, contextual effectiveness and future analysis.

**Output:** Spec 002, the resolved decision register, source register, accepted architecture, migration plan, and implementation contracts are consistent.

## Phase 1: replace the invalid catalog

- Quarantine the current 241-record PC/Jade champion fixture.
- Build the reviewed Wild Rift roster allowlist.
- Create private candidate datasets for champion stats and item economy.
- Verify required fields and official asset mappings.
- Publish complete active and previous immutable snapshots.

**Output:** The application has no dependency on the invalid catalog and can trace every public field.

## Phase 2: deterministic domain

- Implement patch, champion, item, recipe, inventory, and event schemas.
- Implement legal purchase-timeline replay.
- Implement champion median/percentile profiles with coverage.
- Implement raw, marginal, and cumulative efficiency.
- Implement stateful effects, nominal/effective stat deltas, and mechanical-fit contributions.
- Implement active-versus-previous patch replay.

**Output:** Pure TypeScript use cases reproduce every accepted scenario from local fixtures.

## Phase 3: guided static application

- Migrate the legacy frontend to React, TypeScript, and Vite.
- Implement the Spanish-first guided context and action loop.
- Implement item search, filters, recipes, inventory upgrades, and timeline editing.
- Implement progressive result disclosure and uncertainty states.
- Implement local autosave and versioned share URLs.
- Implement responsive and accessible desktop/mobile behavior.

**Output:** An anonymous player can complete and inspect the accepted primary workflow.

## Phase 4: operator workflow and release

- Implement the guided patch-update CLI with Zod contracts.
- Produce human and machine validation reports.
- Record audited approval and content-hashed publication manifests.
- Implement atomic active/previous rotation and rollback.
- Add Vitest, React Testing Library, and Playwright gates.
- Configure Vercel previews and validated production deployment.

**Output:** A manually requested patch can become public without exposing candidates or breaking the last approved release.

## Future efforts, not MVP

- licensed public meta statistics and observed build rankings;
- automatic item alternatives and enemy-aware recommendations;
- runes;
- screenshot upload, OCR, and 5v5 post-game analysis;
- accounts and cloud persistence;
- VIP packaging or any monetization;
- real-time overlay or game-client automation.

Each future effort requires a new destination, source and policy review, and accepted specification.
