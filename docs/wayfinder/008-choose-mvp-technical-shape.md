# Choose the MVP Technical Shape

- **Parent:** [Define the Individual Build Constructor MVP](./mvp-build-constructor-map.md)
- **Label:** `wayfinder:grilling`
- **Status:** closed
- **Assignee:** Ivan
- **Blocked by:** [Choose a Publishable MVP Source Strategy](./010-choose-publishable-source-strategy.md), [Define the Manual Patch Update Workflow](./006-define-manual-patch-update-workflow.md), [Prototype the MVP User Flow](./007-prototype-mvp-user-flow.md)
- **Blocks:** [Close the MVP Product Definition](./009-close-mvp-product-definition.md)

## Question

Given the settled interaction, calculation, data-volume, and operator needs, should the MVP remain a static vanilla application or adopt a build tool, component framework, persistence layer, and deployment target, and what is the minimum architecture that preserves deterministic patch snapshots without premature infrastructure?

## Resolution comment

The MVP becomes a statically deployed React application with a TypeScript domain and operator CLI. It adds build tooling because the guided flow, editable event timeline, patch replay, runtime data validation, and progressive result states exceed the maintainable boundary of the current vanilla prototype. It does not add a public server or database.

### Runtime and repository

- React, TypeScript, and Vite provide the browser application.
- Node.js and TypeScript provide the operator CLI.
- npm remains the package manager and commits one reproducible lockfile.
- The repository remains a single package rather than a monorepo.
- Public runtime code and operator tooling share domain types, schemas, calculations, and application contracts without duplicating formulas.

### Boundaries

The codebase contains:

- pure domain calculations and invariants with no browser, filesystem, or network dependencies;
- application use cases with typed requests and results;
- versioned runtime schemas;
- file adapters for published snapshots and private operator artifacts;
- source-specific CLI adapters;
- a React presentation layer organized with lean Feature-Sliced Design;
- one composition root for the web application and one for the CLI.

Frontend slices and layers are created only when real code needs them. Business calculations cannot live in React components.

### Runtime validation

Zod schemas are the runtime source of truth for external artifacts, canonical snapshots, publication manifests, timeline payloads, and calculation requests. TypeScript types are inferred from those schemas where practical. Validation errors retain field paths and stable error codes.

### Browser state and URLs

The guided constructor uses a pure reducer and small scoped contexts. Browser persistence and URL serialization are adapters around canonical timeline state, not alternate state models.

Share URLs contain a compact, versioned payload with canonical IDs and user-entered events only. They exclude derived values, names, source artifacts, and personal data. Opening a URL validates and migrates or rejects its payload explicitly.

The static SPA uses client routing for the constructor, catalog, and entity details. The deployment provides an SPA fallback so direct links remain valid.

### Published data

Published patches are immutable, content-hashed JSON snapshots. A small publication manifest identifies active and previous patches and points to hashed files. The browser lazily loads only required snapshots and caches hash-addressed files as immutable.

The public application never contacts Riot, WildRiftFire, CommunityDragon, Tencent, Wiki, or Gold Efficiency at runtime.

Private candidates, permitted raw artifacts, and detailed validation reports live in an ignored, access-controlled, backed-up operator workspace. Git stores only approved public snapshots, public provenance, and non-sensitive approval manifests.

An approval manifest includes patch, snapshot and report hashes, approval time, non-sensitive actor identity, acknowledged-warning summary, and reason. Git history complements but does not replace this record.

### Styling and accessibility

CSS Modules isolate feature styles and global CSS custom properties provide a small token layer. The project does not adopt a full component or design-system dependency for the MVP. Shared accessible primitives are added only when repeated behavior justifies them.

### Testing

- Vitest covers pure domain rules, schemas, adapters, and application contracts.
- React Testing Library covers observable guided-flow behavior and uncertainty states.
- Playwright covers the critical anonymous journey, shared URL restoration, active/previous patch replay, and responsive interaction.
- Tests use versioned local fixtures and never depend on live external sources.

### Deployment

Vercel hosts the static build from the private repository, subject to its current free-plan terms for this noncommercial project. The hosting adapter remains replaceable because the output is static.

Branches and pull requests receive preview deployments. Production deploys only from `main` after lint, type checking, unit and component tests, snapshot validation, production build, and required end-to-end checks pass.

No snapshot publication may expose a candidate through a preview or production manifest. Rollback redeploys an approved manifest and retains the withdrawn snapshot.
