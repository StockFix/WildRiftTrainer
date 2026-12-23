import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { STAT_ICON_SOURCES } from '../src/data/stat-icon-sources';

const urls = [...new Set(Object.values(STAT_ICON_SOURCES))];
await mkdir('src/data/stat-icons', { recursive: true });
const icons: Record<string, unknown> = {};
for (const url of urls) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    const mimeType = (response.headers.get('content-type') ?? '').split(';')[0].toLowerCase();
    const valid = mimeType === 'image/png' ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      : mimeType === 'image/jpeg' ? bytes[0] === 255 && bytes[1] === 216 && bytes.at(-2) === 255 && bytes.at(-1) === 217
        : mimeType === 'image/webp' ? bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP'
          : mimeType === 'image/svg+xml' && /^\s*<svg[\s>]/iu.test(bytes.toString('utf8', 0, 512));
    if (!valid || !bytes.length || bytes.length > 1_000_000) throw new Error(`Invalid image signature/MIME ${mimeType}, ${bytes.length} bytes`);
    const extension = mimeType === 'image/jpeg' ? 'jpg' : mimeType.slice('image/'.length);
    const file = `${createHash('sha256').update(url).digest('hex')}.${extension}`;
    await writeFile(`src/data/stat-icons/${file}`, bytes);
    icons[url] = { file: `./stat-icons/${file}`, mimeType, bytes: bytes.byteLength, sha256: createHash('sha256').update(bytes).digest('hex'), retrievedAt: new Date().toISOString(), finalUrl: response.url };
  } catch (error) {
    icons[url] = { unavailable: error instanceof Error ? error.message : 'Fetch failed' };
  }
}
await writeFile('src/data/demo-stat-icon-index.json', `${JSON.stringify({ localOnly: true, noRuntimeFetch: true, sourceRevision: 'd0ed4a1d13e655c11b2a0af5d25fdff34aa9d7bc', icons }, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ requested: urls.length, cached: Object.values(icons).filter((entry) => 'file' in entry).length, unavailable: Object.values(icons).filter((entry) => 'unavailable' in entry).length, entries: icons }, null, 2));
