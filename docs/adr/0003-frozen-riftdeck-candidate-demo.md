# ADR-0003: Frozen Rift Deck candidate demo and learning UI

Status: accepted for the local candidate demo only
Date: 2026-09-28

## Decision

Use a minimal, frozen Rift Deck artifact only inside the existing `candidate-demo` chunk. The browser never requests Rift Deck at runtime, and the artifact is not added to the blocked publication manifest. The captured source is `https://www.riftdeck.com.ar/objetos`, captured at `2026-09-28T13:15:16Z`, with raw capture SHA-256 `aa75703682f881ed859eb40ccea35c8d9d9e47f46ef4bb677102df10361dfe18`. The capture reports 173 source records (169 positive-price, 4 zero-price); licensing and redistribution permission are unknown. Only four factual, nonzero-price basic/intermediate isolator rows needed by the demo are retained, with source IDs, tiers, stat fields and image URLs.

Rift Deck `physic_vamp` maps generically to `physicalVampPercent`. The Cetro Vampírico occurrence is mapped to `lifestealPercent` only through the explicit Patch 7.3 Riot semantic override. Its candidate value is `(1200 - 20 × (500 / 12)) / 8 = 275/6` gold per percent. This is candidate/derived and never verified publication data. Unknown, excluded and unresolved inputs are never subtracted as zero; clean derivations are points, unresolved inputs are intervals, and negative residuals are conflicts.

The gold table exposes `priced`, `derived-candidate`, `partial`/`interval`, `unpriced`, `excluded`, `unknown` and `conflict` statuses. The coverage model keeps `unknown` and `unpriced` pairwise disjoint: `healthRegenerationPercent` and `magicPenetration` are first-class unknown stats, while the current observed catalog has zero unpriced stats. Patch 7.3 candidate isolators now cover Serrated Dirk armor penetration (`125/6`), Last Whisper armor-penetration percentage (`115/3`), Aether Wisp movement-speed percentage (`75/4`), and Forbidden Idol heal/shield strength as a partial interval (`0–200/3` gold per percent) because its `manaRegenerationPercent` input is unresolved. Mercury's Treads is intentionally not priced: `(1200 - 150 × (500 / 150) - 25 × (500 / 20) - 45 × (400 / 25)) / 30 = -43/2`, so its tenacity mapping is retained as a candidate conflict with no value. Derived inputs are displayed with their formula, dependency set, source item, semantic mapping, confidence, and reason. The verified publication schemas and blocked public route remain unchanged.

The demo UI follows the reviewed TasteSkill v2 direction without installing or modifying a shared/default skill profile: restrained tactical workbook, neutral ink surfaces, one amber accent, compact timeline cards, progressive explanation in the selected-step panel, visible provenance, responsive layout, native controls, focus states, live status text and reduced-motion handling. No recommendation, ranking, fake confidence or win-rate claim is introduced. Health regeneration and flat magic penetration remain explicitly unknown; healing/shield strength is displayed as a bounded partial interval when its source row has unresolved mana regeneration.

## Consequences

- Local development and an explicitly candidate-only preview can inspect the derivation artifact; this is not approval for an unauthenticated public deployment.
- Rift Deck images remain external URLs with unknown rights and a neutral fallback; no image mirroring is performed.
- A later publication decision must independently clear source identity, patch semantics, data/image permission and candidate approval before any value can enter verified gold values.
