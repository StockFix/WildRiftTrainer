# Choose a Publishable MVP Source Strategy

- **Parent:** [Define the Individual Build Constructor MVP](./mvp-build-constructor-map.md)
- **Label:** `wayfinder:grilling`
- **Status:** closed
- **Assignee:** Ivan
- **Blocked by:** [Establish the Canonical Champion Roster and Stat Sources](./001-establish-canonical-champion-data.md), [Establish Source Usage and Attribution Constraints](./002-establish-source-usage-constraints.md)
- **Blocks:** [Define the Manual Patch Update Workflow](./006-define-manual-patch-update-workflow.md), [Choose the MVP Technical Shape](./008-choose-mvp-technical-shape.md)

## Question

Which legally and operationally supportable source strategy should the MVP adopt for roster facts, champion stats, item facts, images, and optional China-server meta context: manually curated Riot-published facts, independently validated community datasets, direct official China-server data under an established permission basis, written permission from WildRiftFire, or omission of any field whose reuse rights remain unresolved?

## Resolution comment

The MVP is designed to be publishable under a conservative noncommercial source policy. Public accessibility, attribution, factual origin, or nonprofit intent do not replace a documented reuse basis. A field without that basis is excluded or represented with a placeholder.

### Canonical roster and roles

- The roster is a manually reviewed snapshot of Riot's official Wild Rift champion directory.
- Tencent's feed may corroborate roster completeness but does not contribute exclusive public fields without a documented reuse basis.
- CommunityDragon PC League data is not a Wild Rift roster source.
- Role eligibility is manually reviewed from first-party game or published material and normalized to Riot's five positions.
- Champion class cannot infer role. An unverified role remains absent.

### Champion stats

- A pinned revision of the League Wiki Wild Rift data module may seed a private candidate dataset under its applicable attribution and share-alike terms.
- Every published stat, resource type, and growth rule requires manual verification against the game or first-party material.
- Official Riot patch notes supply reviewed deltas after the accepted baseline.
- An unverified field is excluded from profiles and totals, recorded in the validation report, and never silently accepted as provisional truth.

### Items and economy

- Versioned Wild Rift Gold Efficiency data may seed private candidates while preserving the project's MIT notice for covered work.
- Every item field and formula is verified against the game or first-party patch material before publication.
- The application independently derives gold-value tables and efficiency results from verified inputs. Community precomputed percentages are comparison evidence only.
- Third-party images are not covered merely because code or data files use an MIT licence.

### Assets

- The noncommercial MVP uses only reviewed official Riot assets under the current Legal Jibber Jabber policy.
- Each asset snapshot records original URL, retrieval date, content hash, policy version, and canonical entity mapping.
- The required Riot non-endorsement notice is displayed.
- Missing or uncleared assets use a neutral placeholder.
- Runtime CommunityDragon and WildRiftFire hotlinks are removed from the publishable contract.

### China-server meta statistics

Without written permission or another documented reuse basis, WildRiftFire or Tencent-derived win, pick, and ban rates may exist only in a local private research fixture used to evaluate UI contracts. They cannot enter a public build, distributed repository, published snapshot, or user-facing claim.

The optional UI contract remains empty until a source passes review. This omission does not block the build constructor.

### Candidate and publication boundary

Data moves field by field through:

```text
private candidate → manually verified → canonical published snapshot
                         ↘ excluded with reason
```

Every field retains source, retrieval date, reviewer, verification evidence, status, and patch confidence. Raw third-party artifacts remain private and are retained only when their terms permit it. Public clients receive verified fields and public provenance, never candidate material.

### Attribution and future review

- The general Riot notice and legal links appear in the footer.
- Every gameplay result exposes compact, expandable patch, source, capture date, and calculation-version provenance.
- Relevant third-party licence and attribution notices remain available in the source register.
- Any VIP feature, advertising, subscription, paid distribution, or other monetization requires a new legal and source review. Noncommercial MVP permissions do not carry forward automatically.
