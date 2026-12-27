// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { candidateDemoDataset } from '../src/data/demo-snapshot';
import { DraftComparisonDemo } from '../src/DraftComparisonDemo';

let root: Root | undefined;
let container: HTMLDivElement | undefined;

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);

afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  container?.remove();
  root = undefined;
  container = undefined;
  window.localStorage.clear();
  window.history.replaceState({}, '', '/demo.html');
  vi.unstubAllGlobals();
});

describe('DraftComparisonDemo restore feedback', () => {
  it('[t_5f76568d] S1 renders restore-unavailable without claiming autosave success', async () => {
    const champion = candidateDemoDataset.champions.find((entry) => entry.id === 'champion.senna') ?? candidateDemoDataset.champions[0];
    window.localStorage.clear();
    window.history.replaceState({}, '', '/demo.html?draft=%21');
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);

    await act(async () => root?.render(createElement(DraftComparisonDemo, { champion, role: champion.roles[0] })));

    const statuses = [...container.querySelectorAll('[role="status"]')]
      .filter((node) => !node.closest('[hidden], [aria-hidden="true"]'))
      .map((node) => node.textContent);
    expect(statuses).toContain('No se pudo restaurar la comparación: restore-unavailable.');
    expect(statuses).toContain('Autosave: no disponible');
    expect(statuses).not.toContain('Autosave: guardado');
  }, 15_000);
});
