export const SNAPSHOT_IDENTITY_ALGORITHM = 'sha256' as const;
export const SNAPSHOT_IDENTITY_VERSION = 'snapshot-identity-v1' as const;
export const SNAPSHOT_IDENTITY_ENCODING = 'canonical-json-utf8' as const;

export type SnapshotIdentityDescriptor = {
  readonly algorithm: typeof SNAPSHOT_IDENTITY_ALGORITHM;
  readonly version: typeof SNAPSHOT_IDENTITY_VERSION;
  readonly digest: string;
};

export type SnapshotIntegrityCode = 'snapshot-integrity-mismatch' | 'snapshot-integrity-unavailable';

export type SnapshotIdentityVerification =
  | {
      readonly ok: true;
      readonly digest: string;
      readonly expectedDigest: string;
      readonly declaredDigest: string;
      readonly descriptor: SnapshotIdentityDescriptor;
    }
  | {
      readonly ok: false;
      readonly code: 'snapshot-integrity-mismatch' | 'snapshot-integrity-unavailable';
      readonly reason: string;
      readonly computedDigest: string | null;
      readonly expectedDigest: string | null;
      readonly declaredDigest: string | null;
    };

const SHA256_HEX = /^[a-f0-9]{64}$/u;
const IDENTITY_ALGORITHM_KEYS = ['identityAlgorithm', 'hashAlgorithm', 'algorithm'] as const;
const IDENTITY_VERSION_KEYS = ['identityVersion', 'hashVersion'] as const;
const IDENTITY_CARRIER_KEYS = ['snapshotId', 'snapshotHash', 'contentHash', 'declaredHash'] as const;

/**
 * The identity contract is deliberately small and shared by operator and
 * browser code: UTF-8 bytes of canonical JSON, SHA-256, and this explicit
 * version. Object keys are sorted by code-unit order; array order is data;
 * JSON number, string, boolean and null semantics are retained. Undefined,
 * bigint, functions and non-finite numbers are not identity values.
 */
export function canonicalizeJson(value: unknown): string {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return JSON.stringify(value);
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new TypeError('Snapshot identity cannot contain a non-finite number.');
    return JSON.stringify(value);
  }
  if (typeof value === 'undefined' || typeof value === 'bigint' || typeof value === 'function' || typeof value === 'symbol') {
    throw new TypeError('Snapshot identity cannot contain an unsupported JSON value.');
  }
  if (Array.isArray(value)) return `[${value.map((entry) => canonicalizeJson(entry)).join(',')}]`;
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0);
    return `{${entries.map(([key, nested]) => `${JSON.stringify(key)}:${canonicalizeJson(nested)}`).join(',')}}`;
  }
  throw new TypeError('Snapshot identity cannot contain an unsupported value.');
}

function rotr(value: number, amount: number): number {
  return (value >>> amount) | (value << (32 - amount));
}

const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

/** Synchronous SHA-256 keeps validation usable by static/browser and operator paths alike. */
export function sha256Hex(value: string): string {
  const bytes = new TextEncoder().encode(value);
  const bitLength = bytes.length * 8;
  const paddedLength = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLength);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const high = Math.floor(bitLength / 0x100000000);
  const low = bitLength >>> 0;
  padded[paddedLength - 8] = (high >>> 24) & 0xff;
  padded[paddedLength - 7] = (high >>> 16) & 0xff;
  padded[paddedLength - 6] = (high >>> 8) & 0xff;
  padded[paddedLength - 5] = high & 0xff;
  padded[paddedLength - 4] = (low >>> 24) & 0xff;
  padded[paddedLength - 3] = (low >>> 16) & 0xff;
  padded[paddedLength - 2] = (low >>> 8) & 0xff;
  padded[paddedLength - 1] = low & 0xff;

  const hash = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const words = new Uint32Array(64);
  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let index = 0; index < 16; index += 1) {
      const position = offset + index * 4;
      words[index] = ((padded[position] << 24) | (padded[position + 1] << 16) | (padded[position + 2] << 8) | padded[position + 3]) >>> 0;
    }
    for (let index = 16; index < 64; index += 1) {
      const previous = words[index - 15];
      const secondPrevious = words[index - 2];
      const sigma0 = rotr(previous, 7) ^ rotr(previous, 18) ^ (previous >>> 3);
      const sigma1 = rotr(secondPrevious, 17) ^ rotr(secondPrevious, 19) ^ (secondPrevious >>> 10);
      words[index] = (words[index - 16] + sigma0 + words[index - 7] + sigma1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = hash;
    for (let index = 0; index < 64; index += 1) {
      const sigma1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const choice = (e & f) ^ (~e & g);
      const temporary1 = (h + sigma1 + choice + SHA256_K[index] + words[index]) >>> 0;
      const sigma0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const majority = (a & b) ^ (a & c) ^ (b & c);
      const temporary2 = (sigma0 + majority) >>> 0;
      h = g; g = f; f = e; e = (d + temporary1) >>> 0; d = c; c = b; b = a; a = (temporary1 + temporary2) >>> 0;
    }
    hash[0] = (hash[0] + a) >>> 0; hash[1] = (hash[1] + b) >>> 0; hash[2] = (hash[2] + c) >>> 0; hash[3] = (hash[3] + d) >>> 0;
    hash[4] = (hash[4] + e) >>> 0; hash[5] = (hash[5] + f) >>> 0; hash[6] = (hash[6] + g) >>> 0; hash[7] = (hash[7] + h) >>> 0;
  }
  return hash.map((word) => word.toString(16).padStart(8, '0')).join('');
}

export function computeContentDigest(content: unknown): string {
  return sha256Hex(canonicalizeJson(content));
}

export function snapshotIdentityContent(input: unknown): unknown {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Snapshot identity requires an object snapshot.');
  const source = input as Record<string, unknown>;
  const copy: Record<string, unknown> = { ...source };
  // These are declaration/wrapper carriers, never snapshot content. Nested
  // provenance/artifact hashes remain content and are intentionally covered.
  for (const key of ['snapshotId', 'snapshotHash', 'contentHash', 'declaredHash', 'snapshotIdentity', 'identityAlgorithm', 'hashAlgorithm', 'algorithm', 'identityVersion', 'hashVersion']) delete copy[key];
  if (source.patch && typeof source.patch === 'object' && !Array.isArray(source.patch)) {
    const patch = { ...(source.patch as Record<string, unknown>) };
    for (const key of ['snapshotId', 'snapshotHash', 'contentHash', 'declaredHash', 'snapshotIdentity', 'identityAlgorithm', 'hashAlgorithm', 'algorithm', 'identityVersion', 'hashVersion']) delete patch[key];
    copy.patch = patch;
  }
  return copy;
}

export function computeSnapshotIdentity(input: unknown): SnapshotIdentityDescriptor {
  return {
    algorithm: SNAPSHOT_IDENTITY_ALGORITHM,
    version: SNAPSHOT_IDENTITY_VERSION,
    digest: computeContentDigest(snapshotIdentityContent(input)),
  };
}

export function verifySnapshotIdentity(input: unknown, expectedDigest?: string): SnapshotIdentityVerification {
  const source = input && typeof input === 'object' && !Array.isArray(input) ? input as Record<string, unknown> : null;
  const patch = source?.patch && typeof source.patch === 'object' && !Array.isArray(source.patch) ? source.patch as Record<string, unknown> : null;
  const carriers: Array<{ key: string; value: unknown }> = [
    ...IDENTITY_CARRIER_KEYS.flatMap((key) => patch?.[key] === undefined ? [] : [{ key: `patch.${key}`, value: patch[key] }]),
    ...IDENTITY_CARRIER_KEYS.flatMap((key) => source?.[key] === undefined ? [] : [{ key, value: source[key] }]),
  ];
  const invalidCarrier = carriers.find(({ value }) => typeof value !== 'string' || !SHA256_HEX.test(value));
  if (invalidCarrier) return { ok: false, code: 'snapshot-integrity-unavailable', reason: `Snapshot identity carrier ${invalidCarrier.key} is unavailable.`, computedDigest: null, expectedDigest: expectedDigest ?? null, declaredDigest: null };

  const descriptorScopes = [
    ...(source ? [{ prefix: '', value: source }] : []),
    ...(patch ? [{ prefix: 'patch.', value: patch }] : []),
  ];
  const descriptorCarriers = descriptorScopes.flatMap(({ prefix, value }) => IDENTITY_ALGORITHM_KEYS.flatMap((key) => value[key] === undefined ? [] : [{ key: `${prefix}${key}`, value: value[key] }]));
  const versionCarriers = descriptorScopes.flatMap(({ prefix, value }) => IDENTITY_VERSION_KEYS.flatMap((key) => value[key] === undefined ? [] : [{ key: `${prefix}${key}`, value: value[key] }]));
  if (source?.version !== undefined) versionCarriers.push({ key: 'version', value: source.version });
  if (descriptorCarriers.some(({ value }) => value !== SNAPSHOT_IDENTITY_ALGORITHM) || versionCarriers.some(({ value }) => value !== SNAPSHOT_IDENTITY_VERSION)) {
    return { ok: false, code: 'snapshot-integrity-unavailable', reason: 'Snapshot identity algorithm or version declaration is unsupported.', computedDigest: null, expectedDigest: expectedDigest ?? null, declaredDigest: null };
  }
  const descriptors = descriptorScopes.flatMap(({ prefix, value }) => value.snapshotIdentity === undefined ? [] : [{ key: `${prefix}snapshotIdentity`, value: value.snapshotIdentity }]);
  const descriptorDigests: string[] = [];
  for (const { key, value } of descriptors) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return { ok: false, code: 'snapshot-integrity-unavailable', reason: `Snapshot identity descriptor ${key} is unavailable.`, computedDigest: null, expectedDigest: expectedDigest ?? null, declaredDigest: null };
    const descriptor = value as Record<string, unknown>;
    if (descriptor.algorithm !== SNAPSHOT_IDENTITY_ALGORITHM || descriptor.version !== SNAPSHOT_IDENTITY_VERSION) return { ok: false, code: 'snapshot-integrity-unavailable', reason: `Snapshot identity descriptor ${key} uses an unsupported algorithm or version.`, computedDigest: null, expectedDigest: expectedDigest ?? null, declaredDigest: null };
    if (typeof descriptor.digest !== 'string' || !SHA256_HEX.test(descriptor.digest)) return { ok: false, code: 'snapshot-integrity-unavailable', reason: `Snapshot identity descriptor ${key} is unavailable.`, computedDigest: null, expectedDigest: expectedDigest ?? null, declaredDigest: null };
    descriptorDigests.push(descriptor.digest);
  }
  const declaredValues = [...new Set([...carriers.map(({ value }) => value as string), ...descriptorDigests])];
  if (declaredValues.length > 1) return { ok: false, code: 'snapshot-integrity-mismatch', reason: 'Snapshot identity declaration carriers conflict.', computedDigest: null, expectedDigest: expectedDigest ?? null, declaredDigest: null };
  const declaredDigest = declaredValues[0] ?? null;
  const expected = expectedDigest ?? declaredDigest;
  if (descriptors.some(({ value }) => (value as Record<string, unknown>).digest !== expected)) return { ok: false, code: 'snapshot-integrity-mismatch', reason: 'Snapshot identity descriptor does not match its declared or expected identity.', computedDigest: null, expectedDigest: expected, declaredDigest };
  if (!declaredDigest || !expected || !SHA256_HEX.test(declaredDigest) || !SHA256_HEX.test(expected)) {
    return { ok: false, code: 'snapshot-integrity-unavailable', reason: 'Snapshot identity declaration is missing or is not a SHA-256 digest.', computedDigest: null, expectedDigest: expected, declaredDigest };
  }
  let computedDigest: string;
  try { computedDigest = computeSnapshotIdentity(input).digest; } catch (error) {
    return { ok: false, code: 'snapshot-integrity-unavailable', reason: error instanceof Error ? error.message : 'Snapshot identity could not be computed.', computedDigest: null, expectedDigest: expected, declaredDigest };
  }
  if (declaredDigest !== expected || computedDigest !== expected) {
    return { ok: false, code: 'snapshot-integrity-mismatch', reason: 'Snapshot content does not match its declared or expected identity.', computedDigest, expectedDigest: expected, declaredDigest };
  }
  return { ok: true, digest: computedDigest, expectedDigest: expected, declaredDigest, descriptor: { algorithm: SNAPSHOT_IDENTITY_ALGORITHM, version: SNAPSHOT_IDENTITY_VERSION, digest: computedDigest } };
}

export function identityDescriptorMatches(value: unknown, expected: SnapshotIdentityDescriptor): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const descriptor = value as Record<string, unknown>;
  return descriptor.algorithm === expected.algorithm && descriptor.version === expected.version && descriptor.digest === expected.digest;
}
