import { readFileSync } from 'node:fs';
import { parse } from '@babel/parser';
import { describe, expect, it } from 'vitest';

const source = readFileSync(new URL('../src/DraftComparisonDemo.tsx', import.meta.url), 'utf8').toLocaleLowerCase();

describe('DraftComparison local UI language boundary', () => {
  it('uses neutral A/B comparison language and exposes no recommendation labels', () => {
    expect(source).toContain('draftcomparison');
    expect(source).toContain('not comparable');
    expect(source).toContain('difference');
    expect(source).toContain('result.caveat');
    for (const forbidden of ['better', 'winner', 'recommended', 'best']) expect(source).not.toContain(forbidden);
  });

  it('keeps the two side controls and explicit prefix/provenance surfaces', () => {
    expect(source).toContain('adddraftpurchase(comparison, side, itemid)');
    expect(source).toContain('selectdraftprefix(comparison, side, value)');
    expect(source).toContain('prefix ${index} of ${draft.itemids.length}');
    expect(source).toContain('candidate');
    expect(source).toContain('publicationstatus');
  });

  it('does not report URL restores as saved and surfaces encoded-link failures', () => {
    expect(source.match(/if \(!encoded\) setautosave\('saved'\)/gu)).toHaveLength(2);
    expect(source).toContain("} else if (encoded) {");
  });

  it('[t_5f76568d] S1 keeps A/B persistence independent of presentation and operator tooling', () => {
    const persistence = readFileSync(new URL('../src/application/draft-comparison-persistence.ts', import.meta.url), 'utf8');
    const parsed = parse(persistence, { sourceType: 'module', plugins: ['typescript'] });
    const specifiers = parsed.program.body.flatMap((statement) => {
      if (statement.type === 'ImportDeclaration') return [statement.source.value];
      if ((statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportAllDeclaration') && statement.source) return [statement.source.value];
      return [];
    });
    const forbidden = specifiers.filter((specifier) => specifier === 'react'
      || specifier.startsWith('react-dom')
      || /(?:^|\/)(?:DraftComparisonDemo|DemoApp|demo-main)(?:\.tsx?)?$/u.test(specifier)
      || /(?:^|\/)operator(?:\/|$)/u.test(specifier));

    expect(forbidden).toEqual([]);
  });
});
