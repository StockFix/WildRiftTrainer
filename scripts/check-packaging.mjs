import { access, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { spawn } from 'node:child_process';

const root = resolve(import.meta.dirname, '..');
const distFallback = join(root, 'dist', 'assets', 'item-placeholder.svg');
const previewPort = 5198;
const previewUrl = `http://127.0.0.1:${previewPort}`;

function fail(message) {
  throw new Error(`Packaging check failed: ${message}`);
}

async function waitForPreview() {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${previewUrl}/demo.html`);
      if (response.ok) return;
    } catch {
      // Vite is still starting.
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 100));
  }
  fail(`Vite preview did not become ready at ${previewUrl}`);
}

await access(distFallback).catch(() => fail(`missing ${distFallback}`));
const builtAsset = await readFile(distFallback, 'utf8');
if (!/^\s*<svg\b[^>]*>/iu.test(builtAsset) || /<\/?html\b/iu.test(builtAsset)) {
  fail(`${distFallback} is not an SVG asset (HTML fallback detected)`);
}

const viteExecutable = join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'vite.cmd' : 'vite');
const preview = spawn(viteExecutable, ['preview', '--host', '127.0.0.1', '--port', String(previewPort), '--strictPort'], {
  cwd: root,
  stdio: ['ignore', 'pipe', 'pipe'],
});
try {
  await waitForPreview();
  const response = await fetch(`${previewUrl}/assets/item-placeholder.svg`);
  const contentType = response.headers.get('content-type')?.split(';', 1)[0]?.trim();
  const body = await response.text();
  if (response.status !== 200) fail(`fallback returned HTTP ${response.status}`);
  if (contentType !== 'image/svg+xml') fail(`fallback returned MIME ${contentType ?? '(missing)'}`);
  if (!/^\s*<svg\b[^>]*>/iu.test(body) || /<\/?html\b/iu.test(body)) fail('fallback response resolved to HTML instead of SVG');
} finally {
  preview.kill('SIGTERM');
}

console.log(`Packaging check passed: ${distFallback} and ${previewUrl}/assets/item-placeholder.svg serve image/svg+xml.`);
