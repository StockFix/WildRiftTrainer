import { describe, expect, it } from 'vitest';
import { candidateDemoDataset } from '../src/data/demo-snapshot';
import { candidateGoldValueTable } from '../src/data/demo-gold-values';
import { createCandidateDemoEvaluationContext } from '../src/demo-path';
import { createDraftComparison } from '../src/domain/draft-comparison';
import { createEvaluationContext } from '../src/domain/calculations';
import { createRawOptionExplorer, exploreRawOptions } from '../src/domain/raw-option-explorer';
import { createNonCandidateIdentityContract } from '../src/data/candidate-demo-integrity';
import type { DemoItem } from '../src/data/demo-snapshot';

const champion = candidateDemoDataset.champions.find((entry) => entry.id === 'champion.senna')!;
const items = candidateDemoDataset.items;
const values = { ...candidateGoldValueTable.values, ...candidateGoldValueTable.derivedValues };
const statuses = Object.fromEntries(Object.entries(candidateGoldValueTable.entries).map(([stat, entry]) => [stat, entry.status]));

function comparison(a: readonly string[] = [], b: readonly string[] = []) {
  const context = createCandidateDemoEvaluationContext(champion, champion.roles[0]);
  return createDraftComparison({ champion, items, role: champion.roles[0], context, draftA: { itemIds: a }, draftB: { itemIds: b }, goldValues: values, goldValueStatuses: statuses });
}

function item(id: string, name: string, stats: Record<string, number>, extra: Partial<DemoItem> = {}): DemoItem {
  return {
    id, name, cost: 1000, stats, passives: [], actives: [], buildsFrom: [], buildsInto: [], tags: [], patchId: '7.3',
    category: 'Defensa', sourceCategory: 'DEFENSE ITEMS', sourceCategories: ['DEFENSE ITEMS'], image: '/assets/item-placeholder.svg', candidateProvenance: items[0].candidateProvenance, ...extra,
  };
}
function nonCandidateContract(items: readonly DemoItem[], draft = comparison()) {
  return createNonCandidateIdentityContract({ champion, items, goldValues: values, goldValueStatuses: statuses, context: draft.context });
}

describe('RawOptionExplorer', () => {
  it('enumerates legal direct options and filters duplicate, boots, recipes, components, and slots', () => {
    const direct = items.find((entry) => !entry.tags.includes('boots'))!;
    const duplicate = items.find((entry) => entry.id !== direct.id && !entry.tags.includes('boots'))!;
    const synthetic = [
      item('item.direct', 'Direct', { attackDamage: 12 }),
      item('item.duplicate', 'Duplicate', { attackDamage: 12 }),
      item('item.boots', 'Boots', { moveSpeed: 20 }, { tags: ['boots'] }),
      item('item.recipe', 'Recipe', { attackDamage: 12 }, { buildsFrom: ['item.direct'] }),
      item('item.component', 'Component', { attackDamage: 12 }, { tags: ['component'] }),
    ];
    const draft = comparison([direct.id], []);
    const customItems = [...synthetic, ...items];
    const custom = createDraftComparison({ champion, items: customItems, role: champion.roles[0], context: draft.context, draftA: { itemIds: ['item.direct'] }, draftB: { itemIds: [] }, goldValues: values, goldValueStatuses: statuses, identityContract: nonCandidateContract(customItems, draft) });
    const result = exploreRawOptions(custom, 'A', 1);
    expect(result.status).toBe('available');
    expect(result.options.every((option) => option.legal && option.itemId !== 'item.direct')).toBe(true);
    expect(result.excludedCandidates.map((entry) => entry.itemId)).toEqual(expect.arrayContaining(['item.direct', 'item.recipe', 'item.component']));
    expect(result.options.map((entry) => entry.itemId)).toContain('item.boots');
  });

  it('sorts by numeric raw efficiency and resolves ties by name and id', () => {
    const candidate = items.find((entry) => !entry.tags.includes('boots'))!;
    const second = { ...candidate, id: `${candidate.id}.tie`, name: `${candidate.name} Tie` };
    const customItems = [candidate, second];
    const customContext = createCandidateDemoEvaluationContext(champion, champion.roles[0]);
    const draft = createDraftComparison({ champion, items: customItems, role: champion.roles[0], context: customContext, draftA: { itemIds: [] }, draftB: { itemIds: [] }, goldValues: values, goldValueStatuses: statuses, identityContract: createNonCandidateIdentityContract({ champion, items: customItems, goldValues: values, goldValueStatuses: statuses, context: customContext }) });
    const result = exploreRawOptions(draft, 'A', 0);
    expect(result.options.map((entry) => entry.itemId)).toEqual([...result.options].sort((left, right) => (right.rawEfficiency ?? -Infinity) - (left.rawEfficiency ?? -Infinity) || left.name.localeCompare(right.name, 'es', { sensitivity: 'base' }) || left.itemId.localeCompare(right.itemId)).map((entry) => entry.itemId));
  });

  it('fails closed for a mismatched context without changing draft references or bytes', () => {
    const draft = comparison([], []);
    const wrong = createEvaluationContext({ ...draft.context, datasetId: 'other-dataset' });
    const beforeA = draft.draftA;
    const beforeBytes = JSON.stringify(draft);
    const result = exploreRawOptions(draft, 'A', 0, wrong);
    expect(result).toMatchObject({ status: 'unavailable', reason: 'invalid-context', options: [] });
    expect(draft.draftA).toBe(beforeA);
    expect(JSON.stringify(draft)).toBe(beforeBytes);
  });

  it('returns a typed empty result when six slots leave no legal next option', () => {
    const six = items.filter((entry) => !entry.tags.includes('boots')).slice(0, 6).map((entry) => entry.id);
    const draft = comparison(six, []);
    const result = exploreRawOptions(draft, 'A', 6);
    expect(result).toMatchObject({ status: 'unavailable', reason: 'no-legal-options', options: [], candidates: [] });
    expect(result.excludedCandidates.length).toBeGreaterThan(0);
  });

  it('keeps unavailable valuation buckets out of numeric efficiency and retains excluded evidence', () => {
    const fixtureItems = [
      item('item.priced', 'Priced', { attackDamage: 12 }),
      item('item.partial', 'Partial', { healAndShieldStrengthPercent: 4 }),
      item('item.unknown', 'Unknown', { magicPenetration: 10 }),
      item('item.unpriced', 'Unpriced', { inventedStat: 10 }),
      item('item.conflict', 'Conflict', { maxMana: 10 }),
      item('item.excluded', 'Excluded', { omnivampPercent: 10 }),
    ];
    const fixtureContext = createCandidateDemoEvaluationContext(champion, champion.roles[0]);
    const fixtureValues = { attackDamage: values.attackDamage };
    const fixtureStatuses = { attackDamage: 'priced' as const, healAndShieldStrengthPercent: 'partial' as const, magicPenetration: 'unknown' as const, maxMana: 'conflict' as const, omnivampPercent: 'excluded' as const };
    const draft = createDraftComparison({ champion, items: fixtureItems, role: champion.roles[0], context: fixtureContext, draftA: { itemIds: [] }, draftB: { itemIds: [] }, goldValues: fixtureValues, goldValueStatuses: fixtureStatuses, identityContract: createNonCandidateIdentityContract({ champion, items: fixtureItems, goldValues: fixtureValues, goldValueStatuses: fixtureStatuses, context: fixtureContext }) });
    const result = exploreRawOptions(draft, 'A', 0);
    const byName = new Map(result.options.map((entry) => [entry.name, entry]));
    expect(byName.get('Priced')?.rawEfficiency).toBe(50);
    expect(byName.get('Partial')).toMatchObject({ valuationStatus: 'partial', rawEfficiency: null });
    expect(byName.get('Unknown')).toMatchObject({ valuationStatus: 'unknown', rawEfficiency: null });
    expect(byName.get('Unpriced')).toMatchObject({ valuationStatus: 'unpriced', rawEfficiency: null });
    expect(byName.get('Conflict')).toMatchObject({ valuationStatus: 'conflict', rawEfficiency: null });
    expect(byName.get('Excluded')).toMatchObject({ valuationStatus: 'excluded', rawEfficiency: 0 });
  });

  it('adds through a transactional prefix insertion and preserves the other side', () => {
    const first = items.find((entry) => !entry.tags.includes('boots'))!;
    const second = items.find((entry) => entry.id !== first.id && !entry.tags.includes('boots'))!;
    const draft = comparison([first.id], [second.id]);
    const explorer = createRawOptionExplorer(draft, 'A', 0, draft.context);
    const result = explorer.add(second.id);
    expect(result).toMatchObject({ ok: true });
    if (!result.ok) return;
    expect(result.comparison.draftA.itemIds[0]).toBe(second.id);
    expect(result.comparison.draftA.itemIds[1]).toBe(first.id);
    expect(result.comparison.draftB).toBe(draft.draftB);
    expect(draft.draftA.itemIds).toEqual([first.id]);
  // Candidate integrity re-hashes the complete catalog on each transactional boundary.
  // Keep this expensive contract bounded locally without changing Vitest's global timeout.
  }, 30_000);

  it('fails closed for conflicting duplicate catalog IDs without changing either draft', () => {
    const first = item('item.same-id', 'First definition', { attackDamage: 10 }, { cost: 1000 });
    const last = item('item.same-id', 'Last definition', { attackDamage: 20 }, { cost: 2000 });
    const draft = comparison([], []);
    const ambiguous = createDraftComparison({
      champion,
      items: [first, last],
      role: champion.roles[0],
      context: draft.context,
      draftA: { itemIds: [] },
      draftB: { itemIds: [] },
      goldValues: values,
      goldValueStatuses: statuses,
      identityContract: createNonCandidateIdentityContract({ champion, items: [first, last], goldValues: values, goldValueStatuses: statuses, context: draft.context }),
    });
    const beforeA = ambiguous.draftA;
    const beforeB = ambiguous.draftB;
    const beforeBytes = JSON.stringify(ambiguous);
    const result = exploreRawOptions(ambiguous, 'A', 0);

    expect(result).toMatchObject({ status: 'unavailable', reason: 'invalid-catalog', options: [], legalOptions: [], candidates: [] });
    expect(result.reasonDetail).toContain('item.same-id');
    expect(ambiguous.draftA).toBe(beforeA);
    expect(ambiguous.draftB).toBe(beforeB);
    expect(JSON.stringify(ambiguous)).toBe(beforeBytes);
    expect(createRawOptionExplorer(ambiguous, 'A', 0).add(first.id)).toMatchObject({ ok: false, code: 'RAW_OPTIONS_UNAVAILABLE', comparison: ambiguous });
  });
});
