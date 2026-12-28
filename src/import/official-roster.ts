export type OfficialChampion = {
  id: string;
  slug: string;
  name: string;
  sourceUrl: string;
  iconUrl?: string;
};

const championLinkPattern = /<a\b[^>]*href=["']([^"']*\/champions\/([^"']+)\/?)["'][^>]*>([\s\S]*?)<\/a>/gi;
const markupPattern = /<[^>]+>/g;

const cleanText = (value: string): string => value
  .replace(markupPattern, ' ')
  .replace(/\\+n/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const normalizeSlug = (slug: string): string => decodeURIComponent(slug)
  .replace(/\/$/, '')
  .toLowerCase();

export function parseOfficialChampionRoster(html: string, sourceBaseUrl: string): OfficialChampion[] {
  const records: OfficialChampion[] = [];
  const seen = new Set<string>();

  for (const match of html.matchAll(championLinkPattern)) {
    const [, href, rawSlug, rawName] = match;
    const slug = normalizeSlug(rawSlug);
    const name = cleanText(rawName);
    if (!slug || !name || seen.has(slug)) continue;

    seen.add(slug);
    const imageMatch = rawName.match(/<img\b[^>]*(?:data-src|src)=["']([^"']+)["']/i);
    const iconUrl = imageMatch?.[1] && !imageMatch[1].startsWith('data:') ? new URL(imageMatch[1], sourceBaseUrl).toString() : undefined;
    records.push({
      id: `champion.${slug}`,
      slug,
      name,
      sourceUrl: new URL(href, sourceBaseUrl).toString(),
      ...(iconUrl ? { iconUrl } : {}),
    });
  }

  return records;
}

export function assertRosterMatchesAllowlist(
  records: OfficialChampion[],
  officialSlugs: readonly string[],
): void {
  const expected = new Set(officialSlugs.map(normalizeSlug));
  const actual = new Set(records.map((record) => record.slug));
  const unknown = [...actual].filter((slug) => !expected.has(slug));
  const missing = [...expected].filter((slug) => !actual.has(slug));
  const ids = records.map((record) => record.id);
  const invalidIds = records.filter((record) => record.id !== `champion.${record.slug}`).map((record) => `${record.slug}=${record.id}`);
  const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);

  if (unknown.length || missing.length || records.length !== expected.size || invalidIds.length || duplicateIds.length) {
    throw new Error([
      'Champion roster does not match the official allowlist.',
      unknown.length ? `Unknown: ${unknown.join(', ')}` : '',
      missing.length ? `Missing: ${missing.join(', ')}` : '',
      invalidIds.length ? `Invalid canonical IDs: ${invalidIds.join(', ')}` : '',
      duplicateIds.length ? `Duplicate canonical IDs: ${duplicateIds.join(', ')}` : '',
      `Expected ${expected.size} records, received ${records.length}.`,
    ].filter(Boolean).join(' '));
  }
}
