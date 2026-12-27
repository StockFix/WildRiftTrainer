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
]);

export const DEMO_REQUIRED_MARKERS = Object.freeze([
  /7\.3b/iu,
  /source-reference-only/iu,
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
