# ADR 0004: Evidence-backed source boundaries for candidate data

- Status: accepted for the local candidate demo only
- Date: 2026-09-28
- Scope: Patch 7.3 candidate artifacts and deterministic demo calculations

## Decision

Only frozen, hash-addressed candidate artifacts may feed the local demo. The public application remains fail-closed and the checked-in publication manifest remains blocked. No source is fetched by the browser or application at runtime.

The Patch 7.3 item and stat artifacts from `changchiyou/wildrift-gold-efficiency` are pinned to revision `afe82ba7168ae2d049a1ac6e8b60a2f6fae2524d`. Their raw capture hashes are, respectively:

- items: `ffa236dfe9fe514e2956cdabe2637efe21deae94fc0a3e0ec9f891670cc0c57e`
- stats: `1dcf27cb8be366542e206dd0d9562b7f6b17a0a77a1e4187a9cfeb66632108f6`

The frozen League Wiki champion capture remains candidate-only. Its raw capture hash is `165dfb99da66ca40ddc0dccaf8dcde77d5132cb9747708741b44988826939ca2`; its patch is deliberately null and its per-record growth rule remains `unknown`. The local demo applies the separately reviewed candidate equation documented in [ADR 0006](0006-reviewed-candidate-growth-formula.md), but that calculation rule does not verify the captured values or make them publishable.

Max Mana remains a source stat but has no numeric gold-per-point value. The pinned stat reference, frozen unversioned Rift Deck Tear row, and unverified patch context form a three-way conflict. The conflict is surfaced in coverage and excluded from all numeric efficiency totals rather than being clamped or treated as a point estimate.

Passive and evaluated channels remain separate from innate and item stats. Unknown, unpriced, excluded, partial, and conflict statuses remain disjoint. Candidate-derived values require an explicit derivation chain; unresolved inputs are not treated as zero.

## Intentionally not integrated

The following remain cross-check, research-only, or rights-gated and are not imported into runtime/demo data:

- WildRiftTools and RiftGG
- `iArmanKarimi/wildrift-champions-api`
- Leaguepedia/Fandom Cargo PC gameplay tables
- automated League Wiki capture
- Tencent CN aggregate telemetry
- audited third-party runtime/browser fetches
- inferred recipes and uncleared remote image assets

## Remaining independent-QA gaps

- Verify candidate champion values, level-growth semantics, and patch semantics against first-party evidence; the current formula is deterministic candidate logic only.
- Verify complete item facts, recipes, passive/active semantics, and semantic mappings.
- Establish asset and source redistribution rights before any publication decision.
- Recompute and review every field under the operator approval workflow before unblocking a public snapshot.

## Consequences

The demo is useful for deterministic UI, timeline, passive-channel, and candidate-coverage testing without implying that candidate values are official. Some values are intentionally unknown or unavailable, and the public root continues to show the blocked-publication state. No deployment is authorized by this ADR.
