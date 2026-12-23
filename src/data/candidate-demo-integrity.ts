import { candidateGoldValueTable } from './demo-gold-values';
import { candidateDemoDataset, type CandidateDemoDataset, type DemoChampion, type DemoItem } from './demo-snapshot';
import { computeContentDigest, identityDescriptorMatches, SNAPSHOT_IDENTITY_ALGORITHM, SNAPSHOT_IDENTITY_VERSION, type SnapshotIdentityDescriptor } from '../domain/snapshot-identity';
import type { EvaluationContext } from '../domain/calculations';
import type { DemoGoldStatus } from '../demo-path';

export const CANDIDATE_DEMO_EXCLUDED_INPUTS = Object.freeze([
  'item.passives',
  'item.actives',
  'recipes-and-build-tree',
  'component-purchases',
  'income-simulation',
  'observed-performance',
] as const);

export type CandidateDemoIntegrityResult =
  | { readonly ok: true; readonly identity: SnapshotIdentityDescriptor }
  | { readonly ok: false; readonly code: 'snapshot-integrity-mismatch' | 'snapshot-integrity-unavailable'; readonly reason: string; readonly expectedDigest: string | null; readonly computedDigest: string | null };

export type CandidateEvaluationInputs = {
  readonly dataset?: CandidateDemoDataset;
  readonly champion: DemoChampion;
  readonly items: readonly DemoItem[];
  readonly goldValues?: Readonly<Record<string, number>>;
  readonly goldValueStatuses?: Readonly<Record<string, DemoGoldStatus>>;
  readonly context?: EvaluationContext;
  readonly excludedInputs?: readonly string[];
  readonly identityContract?: NonCandidateIdentityContract;
};

export type NonCandidateIdentityContract = Readonly<{
  mode: 'non-candidate';
  algorithm: typeof SNAPSHOT_IDENTITY_ALGORITHM;
  version: typeof SNAPSHOT_IDENTITY_VERSION;
  digest: string;
}>;

function nonCandidateIdentityContent(inputs: Omit<CandidateEvaluationInputs, 'identityContract'>): unknown {
  return {
    schemaVersion: 1,
    mode: 'non-candidate-evaluation',
    champion: inputs.champion,
    items: inputs.items,
    goldValues: inputs.goldValues ?? {},
    goldValueStatuses: inputs.goldValueStatuses ?? {},
    excludedInputs: inputs.excludedInputs ?? inputs.context?.excludedInputs ?? [],
    context: inputs.context ?? null,
  };
}

export function createNonCandidateIdentityContract(inputs: Omit<CandidateEvaluationInputs, 'identityContract'>): NonCandidateIdentityContract {
  return Object.freeze({ mode: 'non-candidate' as const, algorithm: SNAPSHOT_IDENTITY_ALGORITHM, version: SNAPSHOT_IDENTITY_VERSION, digest: computeContentDigest(nonCandidateIdentityContent(inputs)) });
}

/**
 * Candidate/demo identity content is intentionally separate from its digest
 * declaration. It covers records, provenance, patch/rules metadata, the full
 * candidate valuation table, excluded inputs and calculation metadata.
 */
export function candidateDemoIdentityContent(dataset: CandidateDemoDataset = candidateDemoDataset, goldTable: typeof candidateGoldValueTable = candidateGoldValueTable): unknown {
  return {
    schemaVersion: 1,
    mode: dataset.mode,
    datasetId: dataset.datasetId,
    patchId: dataset.patchId,
    displayName: dataset.displayName,
    rulesVersion: dataset.rulesVersion,
    champions: dataset.champions,
    items: dataset.items,
    provenance: dataset.provenance,
    limitations: dataset.limitations,
    goldTable,
    excludedInputs: [...CANDIDATE_DEMO_EXCLUDED_INPUTS],
    timelineModel: 'purchase-position-level-v1',
  };
}

const candidateDemoDigest = computeContentDigest(candidateDemoIdentityContent());
export const candidateDemoIdentity: SnapshotIdentityDescriptor = Object.freeze({
  algorithm: SNAPSHOT_IDENTITY_ALGORITHM,
  version: SNAPSHOT_IDENTITY_VERSION,
  digest: candidateDemoDigest,
});

function mismatch(reason: string, computedDigest: string | null = null): CandidateDemoIntegrityResult {
  return { ok: false, code: 'snapshot-integrity-mismatch', reason, expectedDigest: candidateDemoIdentity.digest, computedDigest };
}
function unavailable(reason: string): CandidateDemoIntegrityResult {
  return { ok: false, code: 'snapshot-integrity-unavailable', reason, expectedDigest: candidateDemoIdentity.digest, computedDigest: null };
}

export function verifyCandidateDemoIntegrity(dataset: CandidateDemoDataset = candidateDemoDataset, goldTable: typeof candidateGoldValueTable = candidateGoldValueTable): CandidateDemoIntegrityResult {
  try {
    const computedDigest = computeContentDigest(candidateDemoIdentityContent(dataset, goldTable));
    if (computedDigest !== candidateDemoIdentity.digest || !identityDescriptorMatches(candidateDemoIdentity, { ...candidateDemoIdentity, digest: computedDigest })) {
      return mismatch('Candidate snapshot content does not match its declared identity.', computedDigest);
    }
    return { ok: true, identity: candidateDemoIdentity };
  } catch (error) {
    return unavailable(error instanceof Error ? error.message : 'Candidate snapshot identity is unavailable.');
  }
}

/**
 * Verify the complete catalog, not its shape. A candidate caller may not
 * replace, omit, append, or reorder records while retaining candidate status.
 * Synthetic fixtures must use a separate non-candidate contract at their
 * boundary; they are never implicitly authenticated as this candidate.
 */
export function verifyCandidateDemoInputs(items: readonly DemoItem[]): CandidateDemoIntegrityResult {
  return verifyCandidateDemoIntegrity({ ...candidateDemoDataset, items: [...items] });
}

function canonicalGoldValues(): Readonly<Record<string, number>> {
  return { ...candidateGoldValueTable.values, ...candidateGoldValueTable.derivedValues };
}
function canonicalGoldStatuses(): Readonly<Record<string, DemoGoldStatus>> {
  return Object.fromEntries(Object.entries(candidateGoldValueTable.entries).map(([stat, entry]) => [stat, entry.status]));
}
function recordsEqual(left: unknown, right: unknown): boolean {
  try { return computeContentDigest(left) === computeContentDigest(right); } catch { return false; }
}
function recordForChampion(champion: DemoChampion): DemoChampion | undefined {
  return candidateDemoDataset.champions.find((entry) => entry.id === champion.id);
}
function mapsEqualExactly<T>(actual: Readonly<Record<string, T>> | undefined, expected: Readonly<Record<string, T>>): boolean {
  if (!actual) return false;
  const actualKeys = Object.keys(actual);
  const expectedKeys = Object.keys(expected);
  if (actualKeys.length !== expectedKeys.length) return false;
  return expectedKeys.every((key) => Object.hasOwn(actual, key) && actual[key] === expected[key]);
}

/**
 * Verify the exact immutable inputs consumed by replay/evaluation. This is
 * deliberately called at each boundary instead of trusting a comparison's
 * cached result or a caller's context declaration.
 */
export function verifyCandidateEvaluationInputs(inputs: CandidateEvaluationInputs): CandidateDemoIntegrityResult {
  if (inputs.identityContract) {
    if (inputs.identityContract.mode !== 'non-candidate' || inputs.identityContract.algorithm !== SNAPSHOT_IDENTITY_ALGORITHM || inputs.identityContract.version !== SNAPSHOT_IDENTITY_VERSION) return unavailable('The non-candidate identity contract is unsupported.');
    try {
      const computedDigest = computeContentDigest(nonCandidateIdentityContent(inputs));
      if (computedDigest !== inputs.identityContract.digest) return { ok: false, code: 'snapshot-integrity-mismatch', reason: 'Non-candidate evaluation inputs do not match their declared identity.', expectedDigest: inputs.identityContract.digest, computedDigest };
      return { ok: true, identity: inputs.identityContract };
    } catch (error) {
      return unavailable(error instanceof Error ? error.message : 'Non-candidate evaluation identity is unavailable.');
    }
  }
  const datasetIntegrity = verifyCandidateDemoInputs(inputs.items);
  if (!datasetIntegrity.ok) return datasetIntegrity;
  const championRecord = recordForChampion(inputs.champion);
  if (!championRecord || !recordsEqual(inputs.champion, championRecord)) return mismatch('The champion record used for calculation is not the verified candidate record.');

  const excluded = inputs.excludedInputs ?? inputs.context?.excludedInputs;
  if (!excluded || excluded.length !== CANDIDATE_DEMO_EXCLUDED_INPUTS.length || excluded.some((value, index) => value !== CANDIDATE_DEMO_EXCLUDED_INPUTS[index])) {
    return mismatch('The excluded inputs used for calculation do not match the frozen candidate contract.');
  }

  const expectedValues = canonicalGoldValues();
  const expectedStatuses = canonicalGoldStatuses();
  if (!mapsEqualExactly(inputs.goldValues, expectedValues)) return mismatch('The complete gold values supplied to calculation do not match the verified candidate table.');
  if (!mapsEqualExactly(inputs.goldValueStatuses, expectedStatuses)) return mismatch('The complete gold value statuses supplied to calculation do not match the verified candidate table.');
  if (inputs.goldValues && Object.keys(inputs.goldValues).some((key) => !Number.isFinite(inputs.goldValues?.[key]))) return unavailable('A supplied candidate gold value is not finite.');

  if (inputs.context) {
    if (inputs.context.excludedInputs.length !== CANDIDATE_DEMO_EXCLUDED_INPUTS.length || inputs.context.excludedInputs.some((value, index) => value !== CANDIDATE_DEMO_EXCLUDED_INPUTS[index])) {
      return mismatch('The evaluation context carries a divergent excluded-input definition.');
    }
  }
  return datasetIntegrity;
}
