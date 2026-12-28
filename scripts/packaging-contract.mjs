import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

export const PUBLIC_ARTIFACT = Object.freeze({
  name: 'public',
  root: 'dist',
  requiredFiles: Object.freeze([
    'index.html',
    'data/publication-manifest.json',
    'assets/item-placeholder.svg',
  ]),
  allowedFiles: Object.freeze([
    /^index\.html$/u,
    /^data\/publication-manifest\.json$/u,
    /^assets\/[^/]+\.(?:css|js|svg)$/u,
  ]),
});

export const DEMO_ARTIFACT = Object.freeze({
  name: 'demo',
  root: 'dist-demo',
  requiredFiles: Object.freeze([
    'demo.html',
    'data/publication-manifest.json',
    'assets/item-placeholder.svg',
  ]),
  allowedFiles: Object.freeze([
    /^demo\.html$/u,
    /^data\/publication-manifest\.json$/u,
    /^assets\/[^/]+\.(?:css|js|svg|png|jpe?g|webp|gif|avif)$/u,
  ]),
});

export const PAGES_ARTIFACT = Object.freeze({
  name: 'pages',
  root: 'dist-pages',
  requiredFiles: Object.freeze(['index.html', 'data/publication-manifest.json', 'assets/item-placeholder.svg']),
  allowedFiles: Object.freeze([
    /^index\.html$/u,
    /^data\/publication-manifest\.json$/u,
    /^assets\/[^/]+\.(?:css|js|svg|png|jpe?g|webp|gif|avif)$/u,
  ]),
});
export const PUBLIC_FORBIDDEN_MARKERS = Object.freeze([
  /candidate-demo/iu,
  /DraftComparison/iu,
  /DemoApp/iu,
  /demo-main/iu,
  /demo\.html/iu,
  /operator[\\/]candidates/iu,
  /165dfb99da66ca40ddc0dccaf8dcde77d5132cb9747708741b44988826939ca2/iu,
  /ffa236dfe9fe514e2956cdabe2637efe21deae94fc0a3e0ec9f891670cc0c57e/iu,
  /de2e37f400b4f5db3f0232901f0a286d43604b40db3359c71c7fc6e95ce237a6/iu,
  /items_7_3b\.yml/iu,
  /a8324ae0fa2ab72f33d4f8ded15880f991fb59959ec76bbecdfc2520673652d3/iu,
  /be43ffbd83a35d78f30e318bb1c191b9576b63643a4832039178ebcafdc458b5/iu,
  /557295e67e9627bb63eb1cd34dc34e2c26acfd63/iu,
  /champion-wiki-candidates-7-3i/iu,
]);

export const DEMO_REQUIRED_MARKERS = Object.freeze([
  /7\.3i/iu,
  /candidate/iu,
  /source-reference-only/iu,
  /be43ffbd83a35d78f30e318bb1c191b9576b63643a4832039178ebcafdc458b5/iu,
  /a8324ae0fa2ab72f33d4f8ded15880f991fb59959ec76bbecdfc2520673652d3/iu,
  /changchiyou-wildrift-gold-efficiency-items-7\.3i/iu,
  /league-wiki-wild-rift-champion-data/iu,
]);

export const CANDIDATE_FORBIDDEN_MARKERS = Object.freeze([
  /165dfb99da66ca40ddc0dccaf8dcde77d5132cb9747708741b44988826939ca2/iu,
  /ffa236dfe9fe514e2956cdabe2637efe21deae94fc0a3e0ec9f891670cc0c57e/iu,
  /de2e37f400b4f5db3f0232901f0a286d43604b40db3359c71c7fc6e95ce237a6/iu,
  /97efb0b0bd10fb9367ecb65fba234805ebd401f94c6989bbd962628844aa0c6c/iu,
  /wildrift-gold-efficiency-items-7\.3b/iu,
]);

export const TEXT_EXTENSIONS = Object.freeze(new Set(['.html', '.js', '.css', '.svg']));

function toPosix(path) {
  return path.split(sep).join('/');
}

export async function listArtifactFiles(root) {
  const files = [];
  async function visit(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const fullPath = join(directory, entry.name);
      if (entry.isDirectory()) await visit(fullPath);
      else files.push(toPosix(relative(root, fullPath)));
    }
  }
  await visit(root);
  return files.sort();
}

export function isAllowedArtifactFile(artifact, file) {
  return artifact.allowedFiles.some((pattern) => pattern.test(file));
}

export function isTextArtifactFile(file) {
  return TEXT_EXTENSIONS.has(file.slice(file.lastIndexOf('.')));
}

export async function readArtifactText(root, file) {
  return readFile(join(root, file), 'utf8');
}

export function markerMatches(text, markers) {
  return markers.filter((marker) => marker.test(text));
}
