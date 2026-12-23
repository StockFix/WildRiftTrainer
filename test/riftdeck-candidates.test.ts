import { describe, expect, it } from 'vitest';
import {
  appStatForRiftDeckStat,
  cetroLifestealOverride,
  deriveRiftDeckStat,
  patch73CandidateDerivations,
  riftDeckCandidateArtifact,
  riftDeckCandidateDerivations,
} from '../src/import/riftdeck-candidates';

describe('frozen Rift Deck candidate isolators', () => {
  it('preserves capture metadata and the generic physical-vamp mapping', () => {
    expect(riftDeckCandidateArtifact.recordCount).toBe(173);
    expect(riftDeckCandidateArtifact.licenseStatus).toBe('unknown');
    expect(riftDeckCandidateArtifact.records).toHaveLength(4);
    expect(appStatForRiftDeckStat('physic_vamp')).toBe('physicalVampPercent');
    expect(cetroLifestealOverride.targetStat).toBe('lifestealPercent');
  });

  it('derives Tear and Amethyst only after subtracting priced explicit inputs', () => {
    expect(riftDeckCandidateDerivations.maxMana).toMatchObject({ status: 'conflict', confidence: 'conflict', goldPerPoint: null, sourceItemName: 'Lágrima de la Diosa' });
    expect(riftDeckCandidateDerivations.maxMana.reason).toContain('Three-way conflict');
    expect(riftDeckCandidateDerivations.magicPenetrationPercent).toMatchObject({ status: 'derived-candidate', goldPerPoint: 50, sourceItemName: 'Amatista del Vacío' });
  });

  it('derives Patch 7.3 candidate points and keeps the Forbidden Idol interval auditable', () => {
    expect(patch73CandidateDerivations.armorPenetration).toMatchObject({ status: 'derived-candidate', confidence: 'candidate', sourceItemName: 'Serrated Dirk' });
    expect(patch73CandidateDerivations.armorPenetration.goldPerPoint).toBeCloseTo(125 / 6, 12);
    expect(patch73CandidateDerivations.armorPenetrationPercent).toMatchObject({ status: 'derived-candidate', sourceItemName: 'Last Whisper' });
    expect(patch73CandidateDerivations.armorPenetrationPercent.goldPerPoint).toBeCloseTo(115 / 3, 12);
    expect(patch73CandidateDerivations.moveSpeedPercent).toMatchObject({ status: 'derived-candidate', sourceItemName: 'Aether Wisp' });
    expect(patch73CandidateDerivations.moveSpeedPercent.goldPerPoint).toBeCloseTo(75 / 4, 12);
    expect(patch73CandidateDerivations.healAndShieldStrengthPercent).toMatchObject({ status: 'partial', estimateKind: 'interval', sourceItemName: 'Forbidden Idol', sourceItemCost: 900, goldPerPoint: null, lowerBound: 0 });
    expect(patch73CandidateDerivations.healAndShieldStrengthPercent.upperBound).toBeCloseTo(200 / 3, 12);
    expect(patch73CandidateDerivations.healAndShieldStrengthPercent.unresolvedInputs).toContain('manaRegenerationPercent');
    expect(patch73CandidateDerivations.healAndShieldStrengthPercent.formula).toContain('200/3');
    expect(patch73CandidateDerivations.moveSpeedPercent.semanticMapping).toMatchObject({ sourceStat: '% Move Speed', targetStat: 'moveSpeedPercent', patchId: '7.3' });
  });

  it('keeps Mercury’s Treads tenacity as a negative-residual conflict', () => {
    const derivation = patch73CandidateDerivations.tenacityPercent;
    expect(derivation).toMatchObject({ status: 'conflict', confidence: 'conflict', goldPerPoint: null, sourceItemName: "Mercury's Treads", sourceItemCost: 1200, targetQuantity: 30 });
    expect(derivation.formula).toContain('-43/2');
    expect(derivation.semanticMapping).toMatchObject({ sourceStat: '% Tenacity', targetStat: 'tenacityPercent', patchId: '7.3' });
    expect(derivation.reason).toContain('reject');
  });

  it('reproduces the Cetro Vampírico Patch 7.3 override example as 275/6', () => {
    const derivation = riftDeckCandidateDerivations.lifestealPercent;
    expect(derivation.status).toBe('derived-candidate');
    expect(derivation.goldPerPoint).toBeCloseTo(275 / 6, 12);
    expect(derivation.formula).toContain('1200');
    expect(derivation.formula).toContain('20 ×');
    expect(derivation.formula).toContain('/ 8');
  });

  it('exposes health regeneration as unknown and healing strength as a bounded interval', () => {
    expect(riftDeckCandidateDerivations.healthRegenerationPercent.status).toBe('unknown');
    expect(riftDeckCandidateDerivations.healthRegenerationPercent.confidence).toBe('unknown');
    expect(riftDeckCandidateDerivations.magicPenetration.status).toBe('unknown');
    expect(riftDeckCandidateDerivations.healAndShieldStrengthPercent.status).toBe('partial');
    expect(riftDeckCandidateDerivations.healAndShieldStrengthPercent.lowerBound).toBe(0);
    expect(riftDeckCandidateDerivations.healAndShieldStrengthPercent.upperBound).toBeCloseTo(200 / 3, 12);
    expect(riftDeckCandidateDerivations.healAndShieldStrengthPercent.unresolvedInputs).toContain('manaRegenerationPercent');
    expect(riftDeckCandidateDerivations.healAndShieldStrengthPercent.confidence).toBe('partial');
  });

  it('returns an interval and never treats unresolved inputs as zero', () => {
    const record = {
      ...riftDeckCandidateArtifact.records[0],
      sourceRecordId: 'partial',
      name: 'Partial isolator',
      stats: { attack_damage: 20, physic_vamp: 8, magic_vamp: 2 },
    };
    const result = deriveRiftDeckStat('physicalVampPercent', [record], { attackDamage: 500 / 12 });
    expect(result.status).toBe('partial');
    expect(result.goldPerPoint).toBeNull();
    expect(result.lowerBound).toBe(0);
    expect(result.unresolvedInputs).toContain('magicVampPercent');
  });

  it('keeps negative residuals as conflicts rather than a fabricated point', () => {
    const record = { ...riftDeckCandidateArtifact.records[0], sourceRecordId: 'conflict', price: 100 };
    const result = deriveRiftDeckStat('physicalVampPercent', [record], { attackDamage: 500 / 12 });
    expect(result.status).toBe('conflict');
    expect(result.goldPerPoint).toBeNull();
  });
});
