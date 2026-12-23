import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const wiki = 'https://wiki.leagueoflegends.com/en-us';
const envelope = JSON.parse(await readFile('operator/candidates/champion-wiki-candidates.json', 'utf8')) as { records: Array<{ id: string; name: string }> };
const outputDir = 'src/data/champion-art';
await mkdir(outputDir, { recursive: true });
const manifest: { source: string; capturedAt: string; localOnly: true; noRuntimeFetch: true; champions: Record<string, unknown> } = {
  source: wiki,
  capturedAt: new Date().toISOString(),
  localOnly: true,
  noRuntimeFetch: true,
  champions: {},
};
const validTypes = new Map<string, { suffix: string; signature: (bytes: Buffer) => boolean }>([
  ['image/png', { suffix: '.png', signature: (b) => b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) }],
  ['image/jpeg', { suffix: '.jpg', signature: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff }],
  ['image/webp', { suffix: '.webp', signature: (b) => b.length >= 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP' }],
  ['image/gif', { suffix: '.gif', signature: (b) => b.toString('ascii', 0, 3) === 'GIF' }],
]);
const images = new Map<string, { sourcePage: string; sourceUrl: string; bytes: Buffer; contentType: string }>();
for (let offset = 0; offset < envelope.records.length; offset += 40) {
  const group = envelope.records.slice(offset, offset + 40);
  const titles = group.map((champion) => `WR:${champion.name}`).join('|');
  const apiUrl = `${wiki}/api.php?action=query&format=json&prop=pageimages&piprop=thumbnail&pithumbsize=300&titles=${encodeURIComponent(titles)}`;
  try {
    const response = await fetch(apiUrl, { headers: { 'user-agent': 'WildRiftTrainer-local-demo/1.0 (local asset provenance)' }, signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`MediaWiki API HTTP ${response.status}`);
    const payload = await response.json() as { query?: { pages?: Record<string, { title?: string; thumbnail?: { source?: string } }> } };
    const pages = Object.values(payload.query?.pages ?? []);
    for (const champion of group) {
      const pageTitle = `WR:${champion.name}`;
      const page = pages.find((entry) => entry.title?.toLowerCase() === pageTitle.toLowerCase());
      const sourceUrl = page?.thumbnail?.source;
      if (sourceUrl) images.set(champion.id, { sourcePage: `${wiki}/${encodeURIComponent(pageTitle.replaceAll(' ', '_'))}`, sourceUrl, bytes: Buffer.alloc(0), contentType: '' });
    }
  } catch (error) {
    for (const champion of group) manifest.champions[champion.id] = { name: champion.name, sourcePage: `${wiki}/WR:${encodeURIComponent(champion.name)}`, unavailable: error instanceof Error ? error.message : 'MediaWiki lookup failed' };
  }
}
for (const champion of envelope.records) {
  const record = images.get(champion.id);
  if (!record) {
    manifest.champions[champion.id] ??= { name: champion.name, sourcePage: `${wiki}/WR:${encodeURIComponent(champion.name)}`, unavailable: 'No Wild Rift champion page image returned by MediaWiki pageimages.' };
    continue;
  }
  try {
    const response = await fetch(record.sourceUrl, { headers: { 'user-agent': 'WildRiftTrainer-local-demo/1.0 (local asset provenance)' }, signal: AbortSignal.timeout(20000), redirect: 'follow' });
    if (!response.ok) throw new Error(`Image HTTP ${response.status}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    const contentType = (response.headers.get('content-type') ?? '').split(';')[0].toLowerCase();
    const valid = validTypes.get(contentType);
    if (!valid || !valid.signature(bytes) || bytes.byteLength === 0 || bytes.byteLength > 2_000_000) throw new Error(`Invalid image body/type: ${contentType}, ${bytes.byteLength} bytes`);
    const filename = `${createHash('sha256').update(champion.id).digest('hex')}${valid.suffix}`;
    await writeFile(`${outputDir}/${filename}`, bytes);
    manifest.champions[champion.id] = { name: champion.name, sourcePage: record.sourcePage, sourceUrl: record.sourceUrl, retrievedAt: manifest.capturedAt, file: `./champion-art/${filename}`, bytes: bytes.byteLength, mimeType: contentType, sha256: createHash('sha256').update(bytes).digest('hex') };
  } catch (error) {
    manifest.champions[champion.id] = { name: champion.name, sourcePage: record.sourcePage, sourceUrl: record.sourceUrl, unavailable: error instanceof Error ? error.message : 'Image retrieval failed' };
  }
}
await writeFile('src/data/demo-champion-art-index.json', `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
const cached = Object.values(manifest.champions).filter((record) => typeof record === 'object' && record !== null && 'file' in record).length;
console.log(JSON.stringify({ champions: envelope.records.length, cached, unavailable: envelope.records.length - cached, outputDir }, null, 2));
