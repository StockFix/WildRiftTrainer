import { access, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import {
  DEMO_ARTIFACT,
  DEMO_REQUIRED_MARKERS,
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
assertNoPublicDemoEntry(publicArtifact.files);

const statIconIndex = JSON.parse(await readFile(join(root, 'src/data/demo-stat-icon-index.json'), 'utf8'));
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
  if (marker.test(demoText)) fail(`demo artifact contains a runtime network sink: ${marker}`);
}
if (/<img\b[^>]*\bsrc\s*=\s*["']https?:/iu.test(demoText) || /\.src\s*=\s*["']https?:/iu.test(demoText)) {
  fail('demo artifact contains a remote image source sink');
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

console.log(`Packaging check passed: ${publicArtifact.files.length} public files are isolated from ${demoArtifact.files.length} demo files; public and demo preview routes verified.`);
