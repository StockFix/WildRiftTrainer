# SDD-09: Testing, security, observability and operation

- **Status:** accepted for Spec 002
- **Goal:** establish the barriers necessary to publish a reliable data application.

## Test pyramid

### Domain

Pure testing for formulas, invariants, patch compatibility, timeline legality, profiles, effects, fit rules, and coverage.

### Contracts

Test Zod snapshot, manifest, event, URL, error, metadata, and version compatibility.

### Integration

Test the CLI with fixtures, file adapters, idempotence, approval, pointer rotation, and rollback.

### UI

React Testing Library covers guided actions and state presentation. Playwright covers the complete anonymous flow, URL restore, patch replay, responsive behavior, and accessibility.

### Acceptance

Spec 002 scenarios use synthetic, versioned active and previous snapshots.

Do not depend on scraping or external APIs in the main suite.

## Security

- Exclude CLI, raw artifacts, and operator reports from every public artifact. The explicitly scoped Pages candidate preview may include only its bundled candidate records and cached art, never operator files.
- Restrict local operator artifacts and approval credentials to the operator environment.
- Validate size and type of image files.
- Remove EXIF and apply OCR processing limits.
- Escape names and external text to avoid XSS.
- Validate and bound share-URL payload size.
- Do not register sensitive tokens, images, cookies or payloads.
- Use secrets only in the environment's secrets manager.
- Review dependencies and fix reproducible versions.
- Maintain minimal CORS and explicit CSP.

## Privacy

Anonymous MVP requires no accounts. If analytics are stored, there must be consent, configurable retention, deletion and export of user content.

## Observability

Minimum metrics:

- static route and asset failures;
- active/previous snapshot load failures;
- percentage of partial or unknown calculations;
- accepted and rejected imports;
- mapping errors;
- calculation time;
- update-run duration and status;
- publication and rollback result.

Structured logs should include correlation, operation, version and result, without sensitive content.

## Backups and recovery

- Encrypted backups of published data and configuration.
- Restore periodically in an isolated environment.
- Document RPO and RTO before production.
- Keep at least one copy outside the main server.
- Do not depend on reconstructing historical data from an external source that may disappear.

## Deployment

- Separate local, Vercel preview, and production environments; the Pages candidate preview is a separate static artifact and is not the verified Spec 002 application.
- Validate schemas, fixtures, tests, and the target artifact before deploying it.
- Publish verified snapshots by an atomic manifest change; Pages candidate-preview deployment cannot change snapshot publication state.
- Roll back application commit and publication manifest independently.
- Check static routes, hashed snapshots, and manifest references after deployment.
- Do not allow an import to break the query for the last valid snapshot.

## Data quality

Control panel with:

- last import by source;
- coverage by patch and region;
- rows with warnings;
- snapshots close to obsolescence;
- definition changes detected;
- metrics without base value.

## Exit criteria

- There are automatic tests for each core calculation.
- A failure from an external source does not bring down the public application.
- A post can be identified and reverted.
- Secrets do not appear in logs or responses.
- There is a proven backup and recovery procedure.