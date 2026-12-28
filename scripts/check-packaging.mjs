import test from 'node:test';
import { createServer } from 'node:http';
import { access, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import {
  DEMO_ARTIFACT,
  PAGES_ARTIFACT,
  DEMO_REQUIRED_MARKERS,
  CANDIDATE_FORBIDDEN_MARKERS,
  PUBLIC_ARTIFACT,
  PUBLIC_FORBIDDEN_MARKERS,
  isAllowedArtifactFile,
  isTextArtifactFile,
  listArtifactFiles,
  markerMatches,
  readArtifactText,
} from './packaging-contract.mjs';

const root = resolve(import.meta.dirname, '..');
const previewPorts = { public: 5198, demo: 5199 };

function fail(message) {
  throw new Error(`Packaging check failed: ${message}`);
}

async function checkArtifact(artifact) {
  const artifactRoot = join(root, artifact.root);
  await access(artifactRoot).catch(() => fail(`missing ${artifactRoot}`));
  const files = await listArtifactFiles(artifactRoot);
  const missing = artifact.requiredFiles.filter((file) => !files.includes(file));
  if (missing.length) fail(`${artifact.name} artifact is missing: ${missing.join(', ')}`);
  const unexpected = files.filter((file) => !isAllowedArtifactFile(artifact, file));
  if (unexpected.length) fail(`${artifact.name} artifact contains files outside its contract: ${unexpected.join(', ')}`);

  const textFiles = files.filter(isTextArtifactFile);
  const texts = new Map();
  for (const file of textFiles) texts.set(file, await readArtifactText(artifactRoot, file));
  return { artifactRoot, files, texts };
}

function assertNoPublicDemoEntry(files) {
  for (const file of files) {
    if (/^(?:demo(?:\.html)?|assets\/demo-[^/]+\.js)$/iu.test(file)) {
      fail(`public artifact exposes demo entrypoint ${file}`);
    }
  }
}

const publicArtifact = await checkArtifact(PUBLIC_ARTIFACT);
const demoArtifact = await checkArtifact(DEMO_ARTIFACT);
const pagesArtifact = await checkArtifact(PAGES_ARTIFACT);
assertNoPublicDemoEntry(publicArtifact.files);
await test('[t_ba79603d] S3 isolates candidate outputs and keeps verified publication blocked', async () => {
const sourceManifest = JSON.parse(await readFile(join(root, 'public/data/publication-manifest.json'), 'utf8'));
const pagesManifest = JSON.parse(await readFile(join(pagesArtifact.artifactRoot, 'data/publication-manifest.json'), 'utf8'));
if (JSON.stringify(pagesManifest) !== JSON.stringify(sourceManifest)) fail('Pages artifact does not contain the exact checked-in publication manifest');
if (pagesManifest.status !== 'blocked' || pagesManifest.activePatchId !== null || Object.keys(pagesManifest.snapshotHashes ?? {}).length !== 0) fail('Pages artifact opens the verified-snapshot gate');
const pagesText = [...pagesArtifact.texts.values()].join('\\n');
const demoCandidateText = [...demoArtifact.texts.values()].join('\\n');
if (!pagesText.includes('/WildRiftTrainer/assets/') || !pagesText.includes('7.3i') || !/candidate.*unverified|datos candidatos.*sin verificar/iu.test(pagesText)) fail('Pages artifact is missing the prefixed 7.3i candidate preview contract');
for (const [name, text] of [['Pages', pagesText], ['local demo', demoCandidateText]]) {
  if (!text.includes('MIT') || !text.includes('CC BY-SA') || !text.includes('557295e67e9627bb63eb1cd34dc34e2c26acfd63') || !text.includes('League of Legends Wiki')) fail(`${name} artifact is missing applicable candidate source attribution and license notices`);
  for (const noticePart of ['Copyright (c) 2024 changchiyou', 'Permission is hereby granted, free of charge', 'The above copyright notice and this permission notice shall be included in all', 'copies or substantial portions of the Software.', 'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND']) {
    if (!text.includes(noticePart)) fail(`${name} artifact is missing pinned MIT notice text: ${noticePart}`);
  }
}
if ([...publicArtifact.texts.values()].some((text) => /CC BY-SA|wildrift-gold-efficiency.*MIT/iu.test(text))) fail('verified public artifact includes candidate-only license notices');
for (const [artifact, artifactData] of [[DEMO_ARTIFACT, demoArtifact], [PAGES_ARTIFACT, pagesArtifact]]) {
  const text = [...artifactData.texts.values()].join('\\n');
  const missingMarkers = DEMO_REQUIRED_MARKERS.filter((marker) => !marker.test(text));
  const forbiddenMarkers = markerMatches(text, CANDIDATE_FORBIDDEN_MARKERS);
  if (missingMarkers.length) fail(`${artifact.name} artifact is missing current candidate pins: ${missingMarkers.map(String).join(', ')}`);
  if (forbiddenMarkers.length) fail(`${artifact.name} artifact contains historical gameplay pins: ${forbiddenMarkers.map(String).join(', ')}`);
}
if (pagesArtifact.files.some((file) => /^(?:operator|data\/snapshots|reports|demo(?:\.html)?)\//iu.test(file))) fail('Pages artifact contains operator data, snapshots, reports, or an alternate entrypoint');
});

const statIconIndex = JSON.parse(await readFile(join(root, 'src/data/demo-stat-icon-index.json'), 'utf8'));
const pagesText = [...pagesArtifact.texts.values()].join('\n');
const demoText = [...demoArtifact.texts.values()].join('\n');
const statIconEntries = Object.values(statIconIndex.icons).filter((record) => record.file);
if (statIconEntries.length === 0) fail('no locally cached stat icon records are available');
for (const record of statIconEntries) {
  const localPath = join(root, 'src/data', record.file.replace('./', ''));
  const bytes = await readFile(localPath);
  const encoded = bytes.toString('base64');
  if (!demoText.includes(`data:${record.mimeType};base64,${encoded}`)) fail(`demo artifact is missing cached stat icon ${record.file}`);
  if ([...publicArtifact.texts.values()].some((text) => text.includes(encoded))) fail(`public artifact contains demo-only stat icon ${record.file}`);
}
if (/node:crypto|externalized for browser compatibility/iu.test(demoText)) {
  fail('demo artifact includes a Node-only crypto dependency or Vite browser-externalization stub');
}
const candidateIdentifiers = new Set(demoText.match(/\b(?:champion|item)\.[a-z0-9-]+\b/giu) ?? []);
for (const identifier of candidateIdentifiers) {
  if ([...publicArtifact.texts.values()].some((text) => text.includes(identifier))) {
    fail(`public artifact contains demo-only candidate identifier ${identifier}`);
  }
}

const publicManifest = JSON.parse(await readFile(join(publicArtifact.artifactRoot, 'data/publication-manifest.json'), 'utf8'));
if (publicManifest.status !== 'blocked' || publicManifest.activePatchId !== null) {
  fail(`public manifest is not fail-closed: ${JSON.stringify({ status: publicManifest.status, activePatchId: publicManifest.activePatchId })}`);
}

for (const [file, text] of publicArtifact.texts) {
  const matches = markerMatches(text, PUBLIC_FORBIDDEN_MARKERS);
  if (matches.length) fail(`public ${file} contains forbidden markers: ${matches.map(String).join(', ')}`);
}

const missingDemoMarkers = DEMO_REQUIRED_MARKERS.filter((marker) => !marker.test(demoText));
if (missingDemoMarkers.length) fail(`demo artifact is missing required candidate markers: ${missingDemoMarkers.map(String).join(', ')}`);

const runtimeNetworkMarkers = [/\bfetch\s*\(/iu, /XMLHttpRequest/iu, /WebSocket/iu, /EventSource/iu];
for (const marker of runtimeNetworkMarkers) {
  if (marker.test(demoText) || marker.test(pagesText)) fail(`candidate artifact contains a runtime network sink: ${marker}`);
}
if (/<img\b[^>]*\bsrc\s*=["']https?:/iu.test(demoText) || /\.src\s*=["']https?:/iu.test(demoText) || /<img\b[^>]*\bsrc\s*=["']https?:/iu.test(pagesText) || /\.src\s*=["']https?:/iu.test(pagesText)) {
  fail('candidate artifact contains a remote image source sink');
}

const viteExecutable = join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'vite.cmd' : 'vite');

async function waitForPreview(baseUrl, readinessPath) {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${baseUrl}${readinessPath}`);
      if (response.ok) return;
    } catch {
      // Vite is still starting.
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 100));
  }
  fail(`Vite preview did not become ready at ${baseUrl}`);
}

async function previewArtifact(artifact, port, checks) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const preview = spawn(viteExecutable, ['preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort', '--outDir', artifact.root], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  try {
    await waitForPreview(baseUrl, artifact.name === 'demo' ? '/demo.html' : '/');
    await checks(baseUrl);
  } finally {
    preview.kill('SIGTERM');
  }
}

await previewArtifact(PUBLIC_ARTIFACT, previewPorts.public, async (baseUrl) => {
  const rootResponse = await fetch(`${baseUrl}/`);
  if (rootResponse.status !== 200 || !(rootResponse.headers.get('content-type') ?? '').startsWith('text/html')) fail(`public / route returned ${rootResponse.status}`);
  const publicDemoResponse = await fetch(`${baseUrl}/demo.html`);
  if (publicDemoResponse.status === 200 && markerMatches(await publicDemoResponse.text(), DEMO_REQUIRED_MARKERS).length) fail('public /demo.html serves demo content');
  const manifestResponse = await fetch(`${baseUrl}/data/publication-manifest.json`);
  if (manifestResponse.status !== 200 || !(manifestResponse.headers.get('content-type') ?? '').startsWith('application/json')) fail(`public manifest route returned ${manifestResponse.status}`);
  const manifest = await manifestResponse.json();
  if (manifest.status !== 'blocked' || manifest.activePatchId !== null) fail('public preview manifest is not blocked');
  const fallbackResponse = await fetch(`${baseUrl}/assets/item-placeholder.svg`);
  if (fallbackResponse.status !== 200 || !(fallbackResponse.headers.get('content-type') ?? '').startsWith('image/svg+xml')) fail(`public fallback route returned ${fallbackResponse.status}`);
});

await previewArtifact(DEMO_ARTIFACT, previewPorts.demo, async (baseUrl) => {
  const demoResponse = await fetch(`${baseUrl}/demo.html`);
  if (demoResponse.status !== 200 || !(demoResponse.headers.get('content-type') ?? '').startsWith('text/html')) fail(`demo /demo.html route returned ${demoResponse.status}`);
  const demoHtml = await demoResponse.text();
  const demoScript = demoHtml.match(/<script[^>]+src="([^"]+\.js)"/iu)?.[1];
  if (!demoScript) fail('demo /demo.html does not reference a JavaScript entry');
  const demoScriptResponse = await fetch(new URL(demoScript, baseUrl));
  if (demoScriptResponse.status !== 200) fail(`demo JavaScript entry returned ${demoScriptResponse.status}`);
  const demoScriptText = await demoScriptResponse.text();
  if (/node:crypto|externalized for browser compatibility/iu.test(demoScriptText)) fail('demo JavaScript entry contains a Node-only crypto dependency or browser-externalization stub');
  const demoRouteResponse = await fetch(`${baseUrl}/demo`);
  if (demoRouteResponse.status === 200) {
    const body = await demoRouteResponse.text();
    if (!/demo-[^"\s]+\.js/iu.test(body)) fail('demo / route did not resolve the demo entry');
  } else if (demoRouteResponse.status !== 404) {
    fail(`demo / route returned unexpected HTTP ${demoRouteResponse.status}`);
  }
});

await test('[t_c213e376] S1 Pages serves Spanish candidate metadata', async () => {
const pagesBase = '/WildRiftTrainer/';
const pagesServer = createServer(async (request, response) => {
  const requestPath = new URL(request.url ?? '/', 'http://localhost').pathname;
  if (!requestPath.startsWith(pagesBase)) {
    response.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
    return;
  }
  const file = join(pagesArtifact.artifactRoot, decodeURIComponent(requestPath.slice(pagesBase.length)) || 'index.html');
  try {
    const bytes = await readFile(file);
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
    const extension = file.slice(file.lastIndexOf('.'));
    response.writeHead(200, { 'content-type': types[extension] ?? 'application/octet-stream' }).end(bytes);
  } catch {
    response.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
  }
});
await new Promise((resolvePromise) => pagesServer.listen(0, '127.0.0.1', resolvePromise));
try {
  const address = pagesServer.address();
  if (!address || typeof address === 'string') fail('Pages fixture server did not bind');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const indexResponse = await fetch(`${baseUrl}${pagesBase}`);
  if (indexResponse.status !== 200 || !(indexResponse.headers.get('content-type') ?? '').startsWith('text/html')) fail('Pages base index is not typed HTML');
  const html = await indexResponse.text();
  if (!html.includes('<html lang="es">') || !html.includes('<title>Wild Rift Trainer · Vista previa candidata</title>') || !html.includes('content="Vista previa del creador de configuraciones de Wild Rift; los datos son candidatos y no están verificados."')) fail('Pages index does not identify the hosted candidate preview in Spanish');
  const entryUrls = [...html.matchAll(/<(?:script|link)\b[^>]*(?:src|href)="([^"]+)"[^>]*>/giu)].map((match) => match[1]).filter((url) => /\.(?:js|css)$/iu.test(url));
  if (entryUrls.length < 2 || entryUrls.some((url) => !url.startsWith(pagesBase))) fail('Pages index does not reference prefixed constructor JS and CSS');
  const runtimeFiles = new Set(['data/publication-manifest.json', 'assets/item-placeholder.svg']);
  for (const [file, text] of pagesArtifact.texts) {
    for (const match of text.matchAll(/\/WildRiftTrainer\/(?:assets|data)\/[^"'`\s)]+/gu)) {
      const path = match[0].slice(pagesBase.length);
      if (path.includes('data:')) continue;
      runtimeFiles.add(path);
    }
  }
  if (![...pagesArtifact.texts.values()].some((text) => text.includes('/WildRiftTrainer/assets/item-placeholder.svg'))) fail('Pages build omits the prefixed runtime placeholder fallback');
  if ([...pagesArtifact.texts.values()].some((text) => text.includes('"/assets/item-placeholder.svg"'))) fail('Pages placeholder fallback omits the repository base path');
  for (const path of runtimeFiles) {
    const responseForFile = await fetch(new URL(`${pagesBase}${path}`, baseUrl));
    const expectedType = path.endsWith('.json') ? 'application/json' : path.endsWith('.svg') ? 'image/svg+xml' : path.endsWith('.css') ? 'text/css' : path.endsWith('.js') ? 'text/javascript' : null;
    if (responseForFile.status !== 200 || (expectedType && !(responseForFile.headers.get('content-type') ?? '').startsWith(expectedType))) fail(`Pages resource ${path} failed typed HTTP check (${responseForFile.status})`);
  }
  for (const url of entryUrls) {
    const entryResponse = await fetch(new URL(url, baseUrl));
    const expected = url.endsWith('.css') ? 'text/css' : 'text/javascript';
    if (entryResponse.status !== 200 || !(entryResponse.headers.get('content-type') ?? '').startsWith(expected)) fail(`Pages entry ${url} failed typed HTTP check`);
  }
} finally {
  await new Promise((resolvePromise, reject) => pagesServer.close((error) => error ? reject(error) : resolvePromise()));
}
});

console.log(`Packaging check passed: ${publicArtifact.files.length} public, ${demoArtifact.files.length} local-demo, and ${pagesArtifact.files.length} Pages files are isolated; all three previews verified.`);
