import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const source = readFileSync(new URL('../src/DraftComparisonDemo.tsx', import.meta.url), 'utf8').toLocaleLowerCase();

describe('RawOptionExplorer local UI boundary', () => {
  it('exposes side/prefix controls, filters, status evidence, and a transactional add action', () => {
    expect(source).toContain('createrawoptionexplorer');
    expect(source).toContain('addrawoptionpurchase');
    expect(source).toContain('selectedprefix');
    expect(source).toContain('raw efficiency');
    expect(source).toContain('no rankable');
    expect(source).toContain('provenance');
    expect(source).toContain('excludedcandidates');
  });

  it('keeps option language neutral and avoids contextual conclusion labels', () => {
    for (const forbidden of ['better', 'winner', 'recommended', 'recommendation', 'best', 'optimal', 'mejor', 'ganador', 'recomendado', 'óptimo']) expect(source).not.toContain(forbidden);
    expect(source).toContain('no describe la idoneidad');
    expect(source).toContain('not comparable');
  });
});
