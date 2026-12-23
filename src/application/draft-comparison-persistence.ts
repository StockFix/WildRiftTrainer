import { z } from 'zod';
import { candidateDemoDataset, type DemoChampion, type DemoItem } from '../data/demo-snapshot';
import { candidateDemoIdentity, verifyCandidateDemoIntegrity, verifyCandidateEvaluationInputs } from '../data/candidate-demo-integrity';
import { candidateGoldValueTable } from '../data/demo-gold-values';
import { createCandidateDemoEvaluationContext, type DemoGoldStatus } from '../demo-path';
import { validatePassiveStateSemantics, type PassiveTimelineState } from '../demo-mechanics';
import { compareEvaluationContexts, createEvaluationContext, type EvaluationContext } from '../domain/calculations';
import { canonicalizeJson, identityDescriptorMatches, SNAPSHOT_IDENTITY_ALGORITHM, SNAPSHOT_IDENTITY_VERSION, type SnapshotIdentityDescriptor } from '../domain/snapshot-identity';
import { createDraftComparison, draftComparisonIntegrity, type DraftComparison, type DraftSide } from '../domain/draft-comparison';
import { PATCH_7_3_CANDIDATE_TIMELINE_RULES, replayPurchaseOrder } from '../domain/timeline';

export const DRAFT_COMPARISON_SCHEMA_VERSION = 4 as const;
export const DRAFT_COMPARISON_MODE = 'candidate-draft-comparison' as const;
export const DRAFT_COMPARISON_DATASET_ID = 'candidate-demo:patch-7.3:v2' as const;
export const DRAFT_COMPARISON_TIMELINE_MODEL = 'purchase-position-level-v1' as const;
export const DRAFT_COMPARISON_STORAGE_KEY = 'wildrift-trainer:candidate-demo:patch-7.3:draft-comparison:v4';
export const DRAFT_COMPARISON_SHARE_PARAMETER = 'draft';
export const MAX_DRAFT_COMPARISON_JSON_BYTES = 8_192;
export const MAX_DRAFT_COMPARISON_SHARE_LENGTH = 12_000;

const snapshotIdentitySchema = z.object({
  algorithm: z.literal(SNAPSHOT_IDENTITY_ALGORITHM),
  version: z.literal(SNAPSHOT_IDENTITY_VERSION),
  digest: z.string().regex(/^[a-f0-9]{64}$/u),
}).strict();

const passiveCheckpointSchema = z.object({
  afterEventCount: z.number().finite().int().min(1).max(24),
  counterValue: z.number().finite().int().min(0).max(10_000),
}).strict();

const passiveStateSchema = z.object({
  schemaVersion: z.literal(1),
  rulesetId: z.literal('candidate-passives:patch-7.3:v1'),
  championId: z.string().min(1).max(120),
  mechanicId: z.enum(['senna-absolution', 'thresh-damnation', 'bard-chimes', 'unknown']),
  availability: z.enum(['supported', 'unavailable']),
  evaluator: z.enum(['senna-absolution:v1', 'thresh-damnation:v1', 'bard-chimes:unavailable:v1', 'unsupported:v1']),
  checkpoints: z.array(passiveCheckpointSchema).max(24),
}).strict();

const contextSchema = z.object({
  mode: z.literal('candidate-demo'),
  datasetId: z.literal(DRAFT_COMPARISON_DATASET_ID),
  patchId: z.literal('7.3'),
  rulesVersion: z.literal('candidate-completed-items-only-v2'),
  goldTable: z.object({
    identity: z.string().min(1).max(240),
    artifact: z.string().min(1).max(240),
    revision: z.string().min(1).max(240),
    hash: z.string().min(1).max(240),
  }).strict(),
  calculationVersion: z.string().min(1).max(120),
  verificationStatus: z.literal('candidate'),
  championId: z.string().min(1).max(120),
  role: z.string().min(1).max(120),
  excludedInputs: z.array(z.string().min(1).max(160)).max(32),
  contextId: z.string().min(1).max(1_000),
}).strict();

const sideSchema = z.object({
  itemIds: z.array(z.string().min(1).max(160)).max(24),
  passiveState: passiveStateSchema.optional(),
}).strict().superRefine((side, refinement) => {
  if (new Set(side.itemIds).size !== side.itemIds.length) {
    refinement.addIssue({ code: z.ZodIssueCode.custom, path: ['itemIds'], message: 'A draft timeline cannot contain duplicate item IDs.' });
  }
});

export const draftComparisonPayloadSchema = z.object({
  schemaVersion: z.literal(DRAFT_COMPARISON_SCHEMA_VERSION),
  mode: z.literal(DRAFT_COMPARISON_MODE),
  datasetId: z.literal(DRAFT_COMPARISON_DATASET_ID),
  patchId: z.literal('7.3'),
  rulesVersion: z.literal('candidate-completed-items-only-v2'),
  timelineModel: z.literal(DRAFT_COMPARISON_TIMELINE_MODEL),
  championId: z.string().min(1).max(120),
  role: z.string().min(1).max(120),
  context: contextSchema,
  snapshotIdentity: snapshotIdentitySchema,
  selectedSide: z.enum(['A', 'B']),
  selectedPrefix: z.object({ A: z.number().finite().int().min(0).max(24), B: z.number().finite().int().min(0).max(24) }).strict(),
  drafts: z.object({ A: sideSchema, B: sideSchema }).strict(),
}).strict();
export const draftComparisonSchemaV4 = draftComparisonPayloadSchema;

export type DraftComparisonPayload = z.infer<typeof draftComparisonPayloadSchema>;
export type DraftComparisonStorage = Pick<Storage, 'getItem' | 'setItem'> & Partial<Pick<Storage, 'removeItem'>>;
export type DraftComparisonFailureCode = 'share-integrity-mismatch' | 'restore-unavailable';
export type DraftComparisonFailure = {
  readonly ok: false;
  readonly code: DraftComparisonFailureCode;
  readonly reason: string;
};
export type DraftComparisonRestoreResult =
  | { readonly ok: true; readonly comparison: DraftComparison; readonly payload: DraftComparisonPayload }
  | DraftComparisonFailure;
export type DraftComparisonAutosaveResult =
  | { readonly ok: true; readonly status: 'saved'; readonly encoded: string }
  | { readonly ok: false; readonly status: 'rejected' | 'unavailable'; readonly code: DraftComparisonFailureCode; readonly reason: string };

const failure = (code: DraftComparisonFailureCode, reason: string): DraftComparisonFailure => ({ ok: false, code, reason });

function byteLength(value: string): number {
  return new TextEncoder().encode(value).byteLength;
}

function encodeBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  if (typeof btoa === 'function') return btoa(binary).replace(/\+/gu, '-').replace(/\//gu, '_').replace(/=+$/gu, '');
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let output = '';
  for (let index = 0; index < bytes.length; index += 3) {
    const a = bytes[index];
    const b = bytes[index + 1];
    const c = bytes[index + 2];
    output += alphabet[a >> 2];
    output += alphabet[((a & 3) << 4) | ((b ?? 0) >> 4)];
    output += b === undefined ? '=' : alphabet[((b & 15) << 2) | ((c ?? 0) >> 6)];
    output += c === undefined ? '=' : alphabet[c & 63];
  }
  return output.replace(/\+/gu, '-').replace(/\//gu, '_').replace(/=+$/gu, '');
}

function decodeBase64Url(value: string): string {
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_DRAFT_COMPARISON_SHARE_LENGTH || !/^[A-Za-z0-9_-]+$/u.test(value) || value.length % 4 === 1) throw new Error('Share data is malformed.');
  const normalized = value.replace(/-/gu, '+').replace(/_/gu, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  let binary: string;
  try { binary = atob(padded); } catch { throw new Error('Share data is not valid base64.'); }
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { throw new Error('Share data is not valid UTF-8.'); }
}

function canonicalPayloadJson(payload: DraftComparisonPayload): string {
  const json = canonicalizeJson(payload);
  if (byteLength(json) > MAX_DRAFT_COMPARISON_JSON_BYTES) throw new Error('Share data exceeds the canonical payload size limit.');
  return json;
}

function expectedMaps() {
  return {
    goldValues: { ...candidateGoldValueTable.values, ...candidateGoldValueTable.derivedValues },
    goldValueStatuses: Object.fromEntries(Object.entries(candidateGoldValueTable.entries).map(([stat, entry]) => [stat, entry.status])) as Record<string, DemoGoldStatus>,
  };
}

function expectedContext(champion: DemoChampion, role: string): EvaluationContext {
  return createCandidateDemoEvaluationContext(champion, role);
}

function payloadContext(context: EvaluationContext): DraftComparisonPayload['context'] {
  return {
    mode: context.mode,
    datasetId: DRAFT_COMPARISON_DATASET_ID,
    patchId: '7.3',
    rulesVersion: 'candidate-completed-items-only-v2',
    goldTable: { ...context.goldTable },
    calculationVersion: context.calculationVersion,
    verificationStatus: context.verificationStatus,
    championId: context.championId ?? '',
    role: context.role ?? '',
    excludedInputs: [...context.excludedInputs],
    contextId: context.contextId,
  };
}

function contextFromPayload(payload: DraftComparisonPayload): EvaluationContext {
  const { contextId: _contextId, ...input } = payload.context;
  return createEvaluationContext(input);
}

function validatePayloadSemantics(payload: DraftComparisonPayload, champion: DemoChampion, items: readonly DemoItem[], expected: SnapshotIdentityDescriptor, expectedEvaluationContext: EvaluationContext): DraftComparisonFailure | null {
  const localIdentity = verifyCandidateDemoIntegrity();
  if (!localIdentity.ok) return failure('restore-unavailable', localIdentity.reason);
  if (!identityDescriptorMatches(expected, localIdentity.identity)) return failure('share-integrity-mismatch', 'The expected snapshot identity does not match the verified local snapshot.');
  if (!identityDescriptorMatches(payload.snapshotIdentity, expected)) return failure('share-integrity-mismatch', 'Shared comparison has a conflicting snapshot identity descriptor.');
  if (payload.championId !== champion.id || payload.context.championId !== payload.championId || payload.context.role !== payload.role) return failure('share-integrity-mismatch', 'Shared comparison has conflicting champion or role context carriers.');
  if (!champion.roles.some((declaredRole) => declaredRole === payload.role)) return failure('share-integrity-mismatch', 'Shared comparison carries a role that is not declared for the restored champion.');
  if (compareEvaluationContexts(expectedEvaluationContext, expectedContext(champion, payload.role)).status !== 'comparable') return failure('share-integrity-mismatch', 'The expected evaluation context is not the verified local context.');
  if (payload.context.contextId !== expectedEvaluationContext.contextId || compareEvaluationContexts(contextFromPayload(payload), expectedEvaluationContext).status !== 'comparable') return failure('share-integrity-mismatch', 'Shared comparison context does not match the verified local snapshot.');
  if (payload.selectedPrefix.A > payload.drafts.A.itemIds.length || payload.selectedPrefix.B > payload.drafts.B.itemIds.length) return failure('restore-unavailable', 'Selected prefix is outside its canonical timeline.');
  if (payload.context.excludedInputs.some((value, index) => value !== expectedEvaluationContext.excludedInputs[index]) || payload.context.excludedInputs.length !== expectedEvaluationContext.excludedInputs.length) return failure('share-integrity-mismatch', 'Shared comparison carries a conflicting excluded-input context.');
  for (const [side, draft] of Object.entries(payload.drafts) as Array<[DraftSide, DraftComparisonPayload['drafts']['A']]>) {
    if (draft.passiveState) {
      if (!validatePassiveStateSemantics(draft.passiveState, champion.id) || draft.passiveState.checkpoints.some((checkpoint) => checkpoint.afterEventCount > draft.itemIds.length)) return failure('restore-unavailable', `Draft ${side} has invalid position-indexed passive checkpoints.`);
    }
    const replay = replayPurchaseOrder(draft.itemIds, items, PATCH_7_3_CANDIDATE_TIMELINE_RULES);
    if (!replay.ok) return failure('restore-unavailable', `Draft ${side} cannot be replayed: ${replay.reason}`);
  }
  const maps = expectedMaps();
  const integrity = verifyCandidateEvaluationInputs({ champion, items, goldValues: maps.goldValues, goldValueStatuses: maps.goldValueStatuses, context: expectedEvaluationContext });
  if (!integrity.ok) return failure('restore-unavailable', integrity.reason);
  return null;
}

export function draftComparisonPayload(comparison: DraftComparison): DraftComparisonPayload {
  if (comparison.identityContract) throw new Error('Non-candidate comparisons cannot be persisted by the candidate demo schema.');
  const integrity = draftComparisonIntegrity(comparison);
  if (!integrity.ok) throw new Error(`${integrity.code}: ${integrity.reason}`);
  const sidePayload = (side: DraftSide) => {
    const draft = comparison.drafts[side];
    return {
      itemIds: [...draft.itemIds],
      ...(draft.passiveState ? { passiveState: { ...draft.passiveState, checkpoints: draft.passiveState.checkpoints.map((checkpoint) => ({ ...checkpoint })) } } : {}),
    };
  };
  const payload = {
    schemaVersion: DRAFT_COMPARISON_SCHEMA_VERSION,
    mode: DRAFT_COMPARISON_MODE,
    datasetId: DRAFT_COMPARISON_DATASET_ID,
    patchId: '7.3' as const,
    rulesVersion: 'candidate-completed-items-only-v2' as const,
    timelineModel: DRAFT_COMPARISON_TIMELINE_MODEL,
    championId: comparison.champion.id,
    role: comparison.role,
    context: payloadContext(comparison.context),
    snapshotIdentity: candidateDemoIdentity,
    selectedSide: comparison.selectedSide,
    selectedPrefix: { A: comparison.drafts.A.selectedPrefix, B: comparison.drafts.B.selectedPrefix },
    drafts: { A: sidePayload('A'), B: sidePayload('B') },
  } satisfies DraftComparisonPayload;
  return draftComparisonPayloadSchema.parse(payload);
}

export function encodeDraftComparison(payload: DraftComparisonPayload): string {
  const parsed = draftComparisonPayloadSchema.parse(payload);
  const json = canonicalPayloadJson(parsed);
  const encoded = encodeBase64Url(json);
  if (encoded.length > MAX_DRAFT_COMPARISON_SHARE_LENGTH) throw new Error('Share data exceeds the URL size limit.');
  return encoded;
}

export function decodeDraftComparisonResult(value: string, expectedIdentity: SnapshotIdentityDescriptor = candidateDemoIdentity): { readonly ok: true; readonly payload: DraftComparisonPayload } | DraftComparisonFailure {
  try {
    const json = decodeBase64Url(value);
    if (byteLength(json) > MAX_DRAFT_COMPARISON_JSON_BYTES) return failure('restore-unavailable', 'Share data exceeds the canonical payload size limit.');
    const parsed: unknown = JSON.parse(json);
    const payload = draftComparisonPayloadSchema.parse(parsed);
    if (!identityDescriptorMatches(payload.snapshotIdentity, expectedIdentity)) return failure('share-integrity-mismatch', 'Shared comparison has a conflicting snapshot identity descriptor.');
    return { ok: true, payload };
  } catch (error) {
    return failure('restore-unavailable', error instanceof Error ? error.message : 'Shared comparison is unavailable.');
  }
}

export function decodeDraftComparison(value: string, expectedIdentity: SnapshotIdentityDescriptor = candidateDemoIdentity): DraftComparisonPayload | null {
  const result = decodeDraftComparisonResult(value, expectedIdentity);
  return result.ok ? result.payload : null;
}

export type DraftComparisonRestoreOptions = {
  readonly champion?: DemoChampion;
  readonly items?: readonly DemoItem[];
  readonly expectedIdentity?: SnapshotIdentityDescriptor;
  readonly expectedContext?: EvaluationContext;
};

export function restoreDraftComparison(value: string | DraftComparisonPayload, options: DraftComparisonRestoreOptions = {}): DraftComparisonRestoreResult {
  const championItems = options.items ?? candidateDemoDataset.items;
  let objectPayload: DraftComparisonPayload | null = null;
  if (typeof value !== 'string') {
    try { objectPayload = draftComparisonPayloadSchema.parse(value); } catch (error) { return failure('restore-unavailable', error instanceof Error ? error.message : 'Shared comparison is unavailable.'); }
  }
  const champion = options.champion ?? candidateDemoDataset.champions.find((entry) => entry.id === (typeof value === 'string' ? decodeDraftComparison(value)?.championId : objectPayload?.championId));
  if (!champion) return failure('restore-unavailable', 'The champion carried by the comparison is not available in the verified local snapshot.');
  const decoded = typeof value === 'string' ? decodeDraftComparisonResult(value, options.expectedIdentity ?? candidateDemoIdentity) : { ok: true as const, payload: objectPayload! };
  if (!decoded.ok) return decoded;
  const payload = decoded.payload;
  const expected = options.expectedIdentity ?? candidateDemoIdentity;
  const context = options.expectedContext ?? expectedContext(champion, payload.role);
  const semanticFailure = validatePayloadSemantics(payload, champion, championItems, expected, context);
  if (semanticFailure) return semanticFailure;
  const maps = expectedMaps();
  try {
    const comparison = createDraftComparison({
      champion,
      items: championItems,
      role: payload.role,
      context,
      selectedSide: payload.selectedSide,
      draftA: { itemIds: payload.drafts.A.itemIds, selectedPrefix: payload.selectedPrefix.A, passiveState: payload.drafts.A.passiveState as PassiveTimelineState | undefined },
      draftB: { itemIds: payload.drafts.B.itemIds, selectedPrefix: payload.selectedPrefix.B, passiveState: payload.drafts.B.passiveState as PassiveTimelineState | undefined },
      goldValues: maps.goldValues,
      goldValueStatuses: maps.goldValueStatuses,
    });
    if (comparison.contextComparison.status !== 'comparable') return failure('restore-unavailable', 'Restored comparison context is not comparable.');
    return { ok: true, comparison, payload };
  } catch (error) {
    return failure('restore-unavailable', error instanceof Error ? error.message : 'Restored comparison could not be rebuilt.');
  }
}

export function autosaveDraftComparison(storage: DraftComparisonStorage, comparison: DraftComparison): DraftComparisonAutosaveResult {
  let encoded: string;
  try { encoded = encodeDraftComparison(draftComparisonPayload(comparison)); } catch (error) {
    return { ok: false, status: 'unavailable', code: 'restore-unavailable', reason: error instanceof Error ? error.message : 'Comparison cannot be serialized safely.' };
  }
  try {
    storage.setItem(DRAFT_COMPARISON_STORAGE_KEY, encoded);
    if (storage.getItem(DRAFT_COMPARISON_STORAGE_KEY) !== encoded) return { ok: false, status: 'unavailable', code: 'restore-unavailable', reason: 'Browser storage did not verify the saved comparison.' };
    return { ok: true, status: 'saved', encoded };
  } catch (error) {
    return { ok: false, status: 'unavailable', code: 'restore-unavailable', reason: error instanceof Error ? error.message : 'Browser storage is unavailable.' };
  }
}

export function autosaveDraftEdit(storage: DraftComparisonStorage, edit: { ok: true; comparison: DraftComparison } | { ok: false; comparison?: DraftComparison; code?: string; reason?: string }): DraftComparisonAutosaveResult {
  if (!edit.ok) return { ok: false, status: 'rejected', code: 'restore-unavailable', reason: edit.reason ?? 'Rejected edits are not persisted.' };
  return autosaveDraftComparison(storage, edit.comparison);
}

export function readStoredDraftComparisonResult(storage: DraftComparisonStorage, options: DraftComparisonRestoreOptions = {}): DraftComparisonRestoreResult {
  let encoded: string | null;
  try { encoded = storage.getItem(DRAFT_COMPARISON_STORAGE_KEY); } catch { return failure('restore-unavailable', 'Browser storage is unavailable.'); }
  if (!encoded) return failure('restore-unavailable', 'No stored comparison is available.');
  const result = restoreDraftComparison(encoded, options);
  if (!result.ok) {
    try { storage.removeItem?.(DRAFT_COMPARISON_STORAGE_KEY); } catch { /* Corrupt storage is ignored when quarantine is unavailable. */ }
  }
  return result;
}

export function readStoredDraftComparison(storage: DraftComparisonStorage, options: DraftComparisonRestoreOptions = {}): DraftComparison | null {
  const result = readStoredDraftComparisonResult(storage, options);
  return result.ok ? result.comparison : null;
}

export function prepareDraftComparisonShare(comparison: DraftComparison, href: string): { ok: true; encoded: string; url: string } | DraftComparisonFailure {
  try {
    const encoded = encodeDraftComparison(draftComparisonPayload(comparison));
    const url = new URL(href);
    url.search = '';
    url.hash = '';
    url.searchParams.set(DRAFT_COMPARISON_SHARE_PARAMETER, encoded);
    return { ok: true, encoded, url: url.toString() };
  } catch (error) {
    return failure('share-integrity-mismatch', error instanceof Error ? error.message : 'Comparison share data is unavailable.');
  }
}

export async function copyDraftComparisonShare(comparison: DraftComparison, href: string, clipboard?: Pick<Clipboard, 'writeText'>): Promise<{ ok: true; status: 'prepared' | 'clipboard-failure'; url: string } | DraftComparisonFailure> {
  const prepared = prepareDraftComparisonShare(comparison, href);
  if (!prepared.ok) return prepared;
  if (!clipboard) return { ok: true, status: 'clipboard-failure', url: prepared.url };
  try { await clipboard.writeText(prepared.url); return { ok: true, status: 'prepared', url: prepared.url }; } catch { return { ok: true, status: 'clipboard-failure', url: prepared.url }; }
}

export function verifyDraftComparisonPayload(value: DraftComparisonPayload, options: DraftComparisonRestoreOptions = {}): DraftComparisonFailure | null {
  const result = restoreDraftComparison(value, options);
  return result.ok ? null : result;
}

// Naming aliases keep the v4 boundary discoverable beside the older timeline API.
export const encodeDraftComparisonPayload = encodeDraftComparison;
export const decodeDraftComparisonPayload = decodeDraftComparison;
export const writeStoredDraftComparison = autosaveDraftComparison;
export const restoreStoredDraftComparison = readStoredDraftComparisonResult;

export type { SnapshotIdentityDescriptor };
