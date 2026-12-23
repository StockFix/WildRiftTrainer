import { createHash } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { parse } from 'yaml';
import { ITEMS_7_3B_ARTIFACT_BYTES, ITEMS_7_3B_ARTIFACT_HASH, ITEMS_7_3B_CAPTURED_AT, ITEMS_7_3B_SOURCE_URL } from '../src/data/items-7-3b-source';

const raw = await readFile('operator/raw/items_7_3b.yml');
if (raw.byteLength !== ITEMS_7_3B_ARTIFACT_BYTES || createHash('sha256').update(raw).digest('hex') !== ITEMS_7_3B_ARTIFACT_HASH) throw new Error('Refusing art cache: frozen 7.3b source bytes/hash do not match.');
const rows = parse(raw.toString('utf8')) as Array<Record<string, unknown>>;
const urls = [...new Set(rows.flatMap((row) => typeof row.image === 'string' ? [row.image] : []))];
const outputDir = 'src/data/item-art';
await mkdir(outputDir, { recursive: true });
const index: Record<string, { file: string; sha256: string; bytes: number; contentType: string; finalUrl: string; retrievalAt: string; retrievalHeaders: string } | { unavailable: string }> = {};
let nextIndex = 0;
let failed = 0;
async function worker() {
  while (nextIndex < urls.length) {
    const url = urls[nextIndex++];
    try {
      const parsed = new URL(url);
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Unsupported image URL scheme.');
      let lastError = 'No response';
      for (const headers of [undefined, { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36', Referer: 'https://wiki.leagueoflegends.com/' }]) {
        try {
          const response = await fetch(url, { headers, signal: AbortSignal.timeout(15000), redirect: 'follow' });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const bytes = Buffer.from(await response.arrayBuffer());
          if (!bytes.length || bytes.byteLength > 2_000_000) throw new Error(`Image size outside allowed range: ${bytes.byteLength}`);
          const type = response.headers.get('content-type')?.split(';')[0]?.toLowerCase() ?? '';
          const signatureMatches = type === 'image/png' ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
            : type === 'image/jpeg' ? bytes[0] === 0xff && bytes[1] === 0xd8 && bytes.at(-2) === 0xff && bytes.at(-1) === 0xd9
              : type === 'image/webp' ? bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP'
                : type === 'image/gif' ? /^GIF8[79]a$/u.test(bytes.toString('ascii', 0, 6))
                  : type === 'image/avif' ? bytes.toString('ascii', 4, 8) === 'ftyp' && /(?:avif|avis)/u.test(bytes.toString('ascii', 8, 16))
                    : type === 'image/svg+xml' && /^\s*<svg[\s>]/iu.test(bytes.toString('utf8', 0, Math.min(bytes.length, 512)));
          if (!signatureMatches) throw new Error(`Body signature does not match declared image MIME ${type || '(missing)'}`);
          const suffix = type === 'image/jpeg' ? '.jpg' : type === 'image/svg+xml' ? '.svg' : `.${type.slice('image/'.length)}`;
          const filename = `${createHash('sha256').update(url).digest('hex')}${suffix}`;
          const retrievalAt = new Date().toISOString();
          await writeFile(`${outputDir}/${filename}`, bytes);
          index[url] = { file: `./item-art/${filename}`, sha256: createHash('sha256').update(bytes).digest('hex'), bytes: bytes.byteLength, contentType: type, finalUrl: response.url, retrievalAt, retrievalHeaders: headers ? 'browser user-agent + wiki referer' : 'default fetch headers' };
          lastError = '';
          break;
        } catch (error) {
          lastError = error instanceof Error ? error.message : 'Fetch failed';
        }
      }
      if (lastError) throw new Error(lastError);
    } catch (error) {
      failed++;
      index[url] = { unavailable: error instanceof Error ? error.message : 'Fetch failed' };
    }
  }
}
await Promise.all(Array.from({ length: 4 }, () => worker()));
await writeFile('src/data/demo-item-art-index.json', `${JSON.stringify({ sourceUrl: ITEMS_7_3B_SOURCE_URL, sourceArtifactHash: ITEMS_7_3B_ARTIFACT_HASH, capturedAt: ITEMS_7_3B_CAPTURED_AT, localOnly: true, noRuntimeFetch: true, items: index }, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ sourceImages: urls.length, cached: urls.length - failed, unavailable: failed, outputDir }, null, 2));
