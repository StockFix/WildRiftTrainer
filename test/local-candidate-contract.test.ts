import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const adr = readFileSync(new URL('../docs/adr/0005-local-candidate-build-efficiency-lab.md', import.meta.url), 'utf8');
const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
const publicationManifest = JSON.parse(readFileSync(new URL('../public/data/publication-manifest.json', import.meta.url), 'utf8')) as {
  status: string;
  activePatchId: string | null;
};

describe('local candidate lab contract', () => {
  it('keeps candidate use cases distinct from PatchReplay', () => {
    expect(adr).toContain('`DraftComparison`');
    expect(adr).toContain('`RawOptionExplorer`');
    expect(adr).toContain('`PatchReplay` keeps its Spec 002 meaning');
    expect(adr).toContain('same canonical timeline');
    expect(adr).toContain('active published patch and the immediately previous published patch');
  });

  it('documents the candidate-only language boundary and required provenance', () => {
    for (const claim of ['best', 'recommended', 'optimal', 'champion-fit', 'role-fit', 'verified', 'official', 'published', 'release-ready']) {
      expect(adr).toContain(`**${claim}**`);
    }
    for (const boundary of ['no recipes', 'no new external sources', 'no runtime network fetches', 'no credentials', 'no publication/deployment', 'full-cost purchases of completed item candidates']) {
      expect(adr.toLowerCase()).toContain(boundary);
    }
    expect(adr).toContain('source revisions or artifact hashes');
    expect(adr).toContain('calculation/rules version');
    expect(adr).toContain('unresolved inputs');
  });

  it('keeps the public publication gate blocked and makes the ADR discoverable', () => {
    expect(readme).toContain('docs/adr/0005-local-candidate-build-efficiency-lab.md');
    expect(publicationManifest).toMatchObject({ status: 'blocked', activePatchId: null });
  });
});
