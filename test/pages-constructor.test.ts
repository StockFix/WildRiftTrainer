// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parse } from 'yaml';
import { SourceBuildMakerRedesign } from '../src/SourceBuildMakerRedesign';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let root: Root | undefined;
let container: HTMLDivElement | undefined;
const originalBaseUrl = import.meta.env.BASE_URL;
afterEach(() => {
  if (root) act(() => root?.unmount());
  container?.remove();
  vi.unstubAllEnvs();
  root = undefined;
  container = undefined;
});
function mountConstructor(baseUrl = originalBaseUrl) {
  vi.stubEnv('BASE_URL', baseUrl);
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  act(() => root?.render(createElement(SourceBuildMakerRedesign)));
  return container;
}
function click(element: Element) {
  act(() => element.dispatchEvent(new MouseEvent('click', { bubbles: true })));
}

describe('Pages constructor', () => {
  it('[t_d8931712] S1 identifies the hosted candidate preview in page metadata', () => {
    const html = readFileSync('demo.html', 'utf8');
    expect(html).toContain('<title>Wild Rift Trainer · Candidate preview</title>');
    expect(html).toContain('content="Candidate preview of the Wild Rift build constructor; data is unverified."');
  });

  it('[t_d8931712] S1 renders the real candidate constructor and adds a 7.3b item', () => {
    const page = mountConstructor('/WildRiftTrainer/');
    expect(page.querySelector('h1')?.textContent).toMatch(/Plan your six-slot build/i);
    expect(page.textContent).toContain('PATCH 7.3b');
    expect(page.querySelector('.candidate-pill')?.textContent).toMatch(/candidate.*unverified/i);
    const championSelect = page.querySelector<HTMLSelectElement>('#champion-select')!;
    act(() => {
      championSelect.value = 'champion.chogath';
      championSelect.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(page.querySelector<HTMLImageElement>("img[alt=\"Cho'Gath portrait\"]")?.getAttribute('src')).toBe('/WildRiftTrainer/assets/item-placeholder.svg');
    click(page.querySelector('[aria-label="Add item to slot 1"]')!);
    const eligibleItem = page.querySelector<HTMLElement>('.picker-item');
    const itemName = eligibleItem?.querySelector('b')?.textContent;
    expect(itemName).toBeTruthy();
    click(eligibleItem!.querySelector('button')!);
    expect(page.querySelector('#build-heading')?.textContent).toContain('1/6');
    expect(page.querySelector('.build-slots')?.textContent).toContain(itemName);
  });

  it('[t_d8931712] S3 presents only candidate results while verified publication is blocked', () => {
    const page = mountConstructor('/WildRiftTrainer/');
    click(page.querySelector('[aria-label="Add item to slot 1"]')!);
    const eligibleItem = page.querySelector<HTMLElement>('.picker-item');
    const itemName = eligibleItem?.querySelector('b')?.textContent;
    expect(itemName).toBeTruthy();
    click(eligibleItem!.querySelector('button')!);
    const disclosure = [...page.querySelectorAll('summary')].find((summary) => summary.textContent?.includes('Source, candidate status'));
    expect(disclosure).toBeTruthy();
    click(disclosure!);
    expect(page.textContent).toMatch(/publication of verified snapshots remains blocked/i);
    expect(page.querySelector('.candidate-pill')?.textContent).toMatch(/candidate.*unverified/i);
    expect(page.querySelector('.evidence-disclosure')?.textContent).not.toMatch(/verified snapshot published/i);
  });
});

describe('Pages workflow contract', () => {
  it('[t_d8931712] S2 gates Pages deployment on the main build and validation', () => {
    const workflowText = readFileSync('.github/workflows/pages.yml', 'utf8');
    const workflow = parse(workflowText) as { on: { push: { branches: string[] } }; jobs: Record<string, { permissions?: Record<string, string>; needs?: string | string[]; environment?: string | { name?: string }; 'continue-on-error'?: boolean; steps: { run?: string; uses?: string; with?: Record<string, string>; if?: string; 'continue-on-error'?: boolean }[] }> };
    expect(Object.keys(workflow.on)).toEqual(['push']);
    expect(workflow.on.push.branches).toEqual(['main']);
    expect(Object.keys(workflow.on.push)).toEqual(['branches']);
    const build = workflow.jobs.build;
    expect(build.steps.map((step) => step.run).join('\n')).toContain('npm ci');
    expect(build.steps.map((step) => step.run).join('\n')).toContain('npm run typecheck');
    expect(build.steps.map((step) => step.run).join('\n')).toContain('npm test');
    const packageJson = JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> };
    expect(packageJson.scripts['test:packaging']).toContain('npm run build:pages');
    expect(build.steps.some((step) => step.uses?.includes('actions/upload-pages-artifact') && step.with?.path === 'dist-pages')).toBe(true);
    expect(workflow.jobs.deploy.needs).toBe('build');
    expect(workflow.jobs.deploy.environment).toMatchObject({ name: 'github-pages' });
    expect(workflow.jobs.deploy.steps.some((step) => step.uses?.includes('actions/deploy-pages'))).toBe(true);
    expect(workflow.jobs.deploy.permissions?.pages).toBe('write');
    expect(workflow.jobs.deploy.permissions?.['id-token']).toBe('write');
    expect(Object.keys(workflow.jobs.deploy.permissions ?? {}).sort()).toEqual(['id-token', 'pages']);
    expect(build.permissions).toEqual({ contents: 'read', pages: 'read' });
    expect(build['continue-on-error']).not.toBe(true);
    expect(workflow.jobs.deploy['continue-on-error']).not.toBe(true);
    for (const step of [...build.steps, ...workflow.jobs.deploy.steps]) {
      expect(step['continue-on-error']).not.toBe(true);
      expect(step.if ?? '').not.toContain('always()');
    }
  });
});
