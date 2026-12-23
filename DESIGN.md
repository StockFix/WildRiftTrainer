# Local Build Maker Design Contract

## Design read

A focused, game-inspired loadout workbench: item and champion identity provide the atmosphere, while a calm, high-contrast planning surface keeps six slots, source confidence, and current editing state immediately legible. This is an interactive planning tool, not a marketing page or a simulated in-game shop.

## Visual tokens

- Canvas `#111311`, panel `#1a1e1b`, nested panel `#202620`, divider `#3b443d`.
- Primary text `#f4f1e9`, muted text `#aab4aa`, warm action accent `#e9b96e`.
- Candidate/provisional `#c9a3e8`; warning `#f0c879`; unavailable/error `#f19a91`; ready `#9cd0a6`.
- Keep meaning redundantly textual; color never carries source confidence or readiness by itself.
- Use tabular numerals for costs, counts, and percentages; use compact sans-serif headings and readable body text.
- Small radii, restrained borders, consistent 8px spacing increments, no decorative motion required.

## Interaction and layout contract

- The first view prioritizes champion identity/context, six actionable build positions, readiness, and final-set efficiency. Empty-slot copy occupies a flexible track while each Add item action stays in a dedicated column, so copy never wraps into a narrow implicit grid track. Catalogue results are not mounted until a slot's Add item action opens the picker. Search and category filters run against the complete candidate set before the picker limits rendered results to 40; the count describes the actual matching visible subset against the candidate catalogue. The picker offers an explicit clear action. Desktop uses a contained side drawer; mobile uses a bottom sheet with an independently scrolling result region.
- Small screens collapse to one column without horizontal page scrolling; prioritize the build panel before champion details so all six controls fit in the first 390×844 view, and let long provenance identifiers wrap. Keep the concise source-efficiency caveat visible while keeping local candidate disclosures secondary to the build task.
- Six positions remain visible; empty slots are explicit and readable, with dedicated touch-sized Add controls. The user may add, remove, and reorder with named buttons; never require drag gestures or force an order.
- Duplicate IDs are visibly disabled with a local-rule explanation. The summary announces incomplete, missing-boots, invalid, and ready states in a polite live region.
- Every picker item exposes its category, price, cited efficiency (when available), and source amount/formula progressively; formulas are never executed. Item images are optional, local-only, have meaningful alt text, and retain source/hash provenance.
- Show a cost-weighted source-reported efficiency for the complete selected set and each ordered prefix: `Σ(cost × source amount) / Σ(cost)`. The complete set is permutation-invariant; reordering changes only the prefix path. This is descriptive source evidence, not a purchase-time result, combat score, recommendation, or synergy model. Missing/nonpositive cost or missing/unparseable amount makes the entire relevant aggregate unavailable.
- Keep the gold-efficiency aggregate separate from the champion-stat snapshot. Add only recognized unconditional nominal item deltas to same-named champion fields; percentage channels remain distinct and are never converted into effective combat totals without verified patch-aligned conversion rules. Growth remains unscaled.
- The local candidate builder's ordered stat path shows each contributing prefix as captured base → that item's declared `(+X)` delta → nominal flat prefix total (`Y`) only for compatible same-key flat channels. Missing champion base remains unavailable, never zero. Percentage channels show the per-item declaration and, when useful, the clearly labelled sum of item-declared percentage points; the effective champion percentage remains unavailable because no patch-aligned Wild Rift stacking/conversion/cap rule is verified. This projection is not the gold-efficiency metric.
- Resolve stat artwork by exact 7.3b source `type`, using demo-local cached images and the `demo-stat-icon-index.json` URL/MIME/bytes/SHA-256/retrieval provenance. Keep a visible text label and value; icons are decorative to assistive technology. Missing cache entries use the readable text label without a remote request.
- Keep observed source values distinct from local descriptive aggregation and from any future recommendation. Candidate patch, capture, coverage, and limitations remain visible.

## Accessibility and responsive checks

- Native labelled input/select and semantic headings, buttons, sections, and links; icon-only actions carry accessible names.
- Visible focus indicators, logical keyboard order, keyboard alternatives for reorder, and live announcements for selection/build validity.
- The item picker focuses search on open, traps Tab focus while modal, closes on Escape, and restores focus to the invoking slot action. Result counts and add/reject feedback are announced politely.
- At narrow/mobile widths target at least 44px controls and 16px text inputs; test 320px width, 200% zoom, and both orientations. No content is color-only or clipped.
- Honor `prefers-reduced-motion`; no auto-playing or essential motion.
- Test empty, partial, six non-boots, valid boots-plus-five, duplicate attempt, unavailable formula/amount, and missing local image states.

## Evidence boundaries

The UI is local-only candidate evidence for frozen Patch 7.3b item data and an unversioned champion capture. It does not simulate recipes, game-time purchases, boot upgrades, champion growth, effects, synergy, opponent context, or gameplay optimality. No runtime network requests or remote assets. Stat icons are cached from the reference mapping for this local demo only and do not clear third-party rights for distribution.

Guidance consulted for this iteration: TasteSkill (apply design-read and coherence advice, not landing-page heuristics), Vercel Web Interface Guidelines, and VoltAgent/awesome-design-md (semantic tokens and component-state contracts). These are references, not copied UI or assets.
