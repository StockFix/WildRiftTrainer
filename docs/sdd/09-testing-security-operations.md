# SDD-09: Testing, security, observability and operation

- **Status:** proposed
- **Goal:** establish the barriers necessary to publish a reliable data application.

## Test pyramid

### Domain

Pure testing for formulas, invariants, patch compatibility, ranking, samples and rules.

### Contracts

Tested API serialization, errors, pagination, metadata and version compatibility.

### Integration

Import tests with fixtures, persistence, transactions, idempotence and publication.

### UI

Testing critical flows: filter, calculate, compare, view provenance, empty states and accessibility.

### Acceptance

Complete scenarios with synthetic data: select patch, search for champion, compare builds and explain a metric.

Do not depend on scraping or external APIs in the main suite.

## Security

- Separate public client, query API and administrative operations.
- Authenticate and authorize imports and approvals.
- Validate size and type of image files.
- Remove EXIF and apply OCR processing limits.
- Escape names and external text to avoid XSS.
- Rate limit for image search, calculation and upload.
- Do not register sensitive tokens, images, cookies or payloads.
- Use secrets only in the environment's secrets manager.
- Review dependencies and fix reproducible versions.
- Maintain minimal CORS and explicit CSP.

## Privacy

Anonymous MVP requires no accounts. If analytics are stored, there must be consent, configurable retention, deletion and export of user content.

## Observability

Minimum metrics:

- latency and errors per route;
- patch queries;
- percentage of results without data;
- accepted and rejected imports;
- mapping errors;
- calculation time;
- OCR queue size and status;
- rate of confirmed or corrected OCR fields.

Structured logs should include correlation, operation, version and result, without sensitive content.

## Backups and recovery

- Encrypted backups of published data and configuration.
- Restore periodically in an isolated environment.
- Document RPO and RTO before production.
- Keep at least one copy outside the main server.
- Do not depend on reconstructing historical data from an external source that may disappear.

## Deployment

- Separate local, staging and production environments.
- Validate fixtures and migrations before deploying.
- Publish atomically.
- Have application and data rollback.
- Run API, persistence and data source health checks.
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