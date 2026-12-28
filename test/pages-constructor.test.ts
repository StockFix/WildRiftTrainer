// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parse } from 'yaml';
import { SourceBuildMakerRedesign } from '../src/SourceBuildMakerRedesign';
import { ITEMS_7_3I_ARTIFACT_HASH, ITEMS_7_3I_CAPTURED_AT, ITEMS_7_3I_PARSER_SCHEMA_VERSION, ITEMS_7_3I_SOURCE_REVISION, ITEMS_7_3I_SOURCE_URL } from '../src/data/items-7-3i-source';
import { PINNED_ITEMS_MIT_LICENSE } from '../src/data/pinned-items-mit-license';
import championEnvelope from '../operator/candidates/champion-wiki-candidates-7-3i.json';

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
  it('[t_ba79603d] S2 selects refreshed champions and items', () => {
    const page = mountConstructor('/WildRiftTrainer/');
    const championSelect = page.querySelector<HTMLSelectElement>('#champion-select')!;
    for (const [id, name] of [['champion.sylas', 'Sylas'], ['champion.reksai', "Rek'Sai"]]) {
      expect([...championSelect.options].some((option) => option.value === id)).toBe(true);
      act(() => { championSelect.value = id; championSelect.dispatchEvent(new Event('change', { bubbles: true })); });
      expect(page.querySelector('.champion-identity')?.textContent).toContain(name);
    }
    click(page.querySelector('[aria-label*="Añadir objeto desde la posición 1;"]')!);
    const search = page.querySelector<HTMLInputElement>('#item-search')!;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(search, 'Stormsurge');
      search.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const stormsurge = page.querySelector<HTMLElement>('.picker-item')!;
    expect(stormsurge.querySelector('b')?.textContent).toBe('Stormsurge');
    expect(stormsurge.textContent).toContain('2900 de oro de origen');
    click(stormsurge.querySelector('button')!);
    expect(page.querySelector('.build-slots')?.textContent).toContain('Stormsurge');
    expect(page.textContent).not.toContain('changchiyou-wildrift-gold-efficiency-items-7.3b');
  });

  it('[t_ba79603d] S1 displays separate versions and both source pins', () => {
    const page = mountConstructor('/WildRiftTrainer/');
    expect(page.querySelector('.patch-badge')?.textContent).toBe('PARCHE 7.3i');
    expect(page.textContent).toContain('Datos candidatos · sin verificar');
    click(page.querySelector('.evidence-disclosure summary')!);
    const evidence = page.querySelector('.evidence-disclosure')?.textContent ?? '';
    expect(evidence).toContain('versión 0.3.0');
    expect(evidence).toContain('changchiyou-wildrift-gold-efficiency-items-7.3i');
    expect(evidence).toContain(ITEMS_7_3I_CAPTURED_AT);
    expect(evidence).toContain(ITEMS_7_3I_SOURCE_REVISION);
    expect(evidence).toContain(ITEMS_7_3I_ARTIFACT_HASH);
    expect(evidence).toContain(ITEMS_7_3I_PARSER_SCHEMA_VERSION);
    expect(evidence).toContain('league-wiki-wild-rift-champion-data');
    expect(evidence).toContain(championEnvelope.capturedAt);
    expect(evidence).toContain(championEnvelope.sourceRevision);
    expect(evidence).toContain(championEnvelope.artifactHash);
    expect(evidence).toContain('parche de estadísticas no declarado');
    expect(evidence).toContain('MIT');
    expect(evidence).toContain('CC BY-SA');
    expect(evidence).toContain('Estos avisos no amplían la autorización');
    expect(page.querySelector('.evidence-disclosure a[href*="/LICENSE"]')?.getAttribute('href')).toContain('557295e67e9627bb63eb1cd34dc34e2c26acfd63/LICENSE');
    expect(page.querySelector('.evidence-disclosure .license-text pre')?.textContent?.replace(/\s+/gu, ' ').trim()).toBe(PINNED_ITEMS_MIT_LICENSE.replace(/\s+/gu, ' ').trim());
    expect(page.querySelector('.evidence-disclosure a[href*="Copyrights"]')?.getAttribute('href')).toContain('League_of_Legends_Wiki:Copyrights');
  });

  it('[t_ba79603d] S1 shows package metadata and Spanish candidate state', () => {
    const page = mountConstructor('/WildRiftTrainer/');
    expect(page.textContent).toContain('PARCHE 7.3i');
    expect(page.textContent).toContain('Datos candidatos · sin verificar');
    expect(page.textContent).not.toContain('PARCHE 7.3b');
  });

  it('[t_c213e376] S1 shows the candidate workflow in Spanish', () => {
    const page = mountConstructor('/WildRiftTrainer/');
    expect(page.querySelector('h1')?.textContent).toContain('Planifica tu');
    expect(page.querySelector('#build-heading')?.textContent).toContain('Tu configuración');
    expect(page.querySelector('.build-slots')?.querySelectorAll('li')).toHaveLength(6);
    expect(page.querySelector('[aria-label*="Añadir objeto desde la posición 1;"]')).toBeTruthy();
    expect(page.querySelector('.build-title-row')?.textContent).toContain('0/6');
    expect(page.textContent).toContain('Datos candidatos · sin verificar');
    expect(page.textContent).toContain('Empieza tu configuración');
    expect(page.textContent).toContain('Añade objetos para calcular');
    expect(page.querySelector('.add-slot-next')?.textContent).toContain('Añadir siguiente');
    const championSelect = page.querySelector<HTMLSelectElement>('#champion-select')!;
    expect(championSelect.value).toBe('champion.aatrox');
    expect(page.querySelector('.champion-identity')?.textContent).toContain('Barón · Jungla');
    expect(page.querySelector('.champion-identity')?.textContent).toContain('Pozo de sangre');
    expect(page.querySelector('.redesign-layout')?.firstElementChild?.classList.contains('redesign-build')).toBe(true);
    expect(page.querySelector('nav[aria-label="Navegación principal"] a[href="#sources"]')?.textContent).toBe('Fuentes y límites');
  });

  it('[t_c213e376] S1 identifies the hosted candidate preview in page metadata', () => {
    const html = readFileSync('demo.html', 'utf8');
    expect(html).toContain('<title>Wild Rift Trainer · Vista previa candidata</title>');
    expect(html).toContain('content="Vista previa del creador de configuraciones de Wild Rift; los datos son candidatos y no están verificados."');
    expect(html).toContain('<html lang="es">');
  });

  it('[t_ba79603d] S2 renders the real candidate constructor and adds a 7.3i item', () => {
    const page = mountConstructor('/WildRiftTrainer/');
    expect(page.querySelector('h1')?.textContent).toContain('Planifica tu');
    expect(page.textContent).toContain('PARCHE 7.3i');
    expect(page.querySelector('.candidate-pill')?.textContent).toContain('Datos candidatos · sin verificar');
    const championSelect = page.querySelector<HTMLSelectElement>('#champion-select')!;
    act(() => {
      championSelect.value = 'champion.chogath';
      championSelect.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(page.querySelector<HTMLImageElement>("img[alt=\"Retrato de Cho'Gath\"]")?.getAttribute('src')).toBe('/WildRiftTrainer/assets/item-placeholder.svg');
    click(page.querySelector('[aria-label*="Añadir objeto desde la posición 1;"]')!);
    const eligibleItem = page.querySelector<HTMLElement>('.picker-item');
    const itemName = eligibleItem?.querySelector('b')?.textContent;
    expect(itemName).toBeTruthy();
    click(eligibleItem!.querySelector('button')!);
    expect(page.querySelector('#build-heading')?.textContent).toContain('1/6');
    expect(page.querySelector('.build-slots')?.textContent).toContain(itemName);
  });

  it('[t_ba79603d] S3 discloses candidate limitations after selection', () => {
    const page = mountConstructor('/WildRiftTrainer/');
    click(page.querySelector('[aria-label*="Añadir objeto desde la posición 1;"]')!);
    const selected = page.querySelector<HTMLElement>('.picker-item:not(:has(button:disabled))')!;
    expect(selected.textContent).toContain('Candidato sin verificar');
    expect(selected.textContent).toContain('changchiyou-wildrift-gold-efficiency-items-7.3i');
    expect(page.querySelector('.picker-candidate-note')?.textContent).toContain('Candidato sin verificar');
    expect(page.querySelector('.picker-candidate-note')?.textContent).toContain('changchiyou-wildrift-gold-efficiency-items-7.3i');
    expect(page.querySelector('.picker-candidate-note a')?.getAttribute('href')).toContain('items_7_3i.yml');
    click(selected.querySelector('button')!);
    expect(page.querySelector('.candidate-pill')?.textContent).toBe('Datos candidatos · sin verificar');
    expect(page.querySelector('.build-slot.has-item .slot-copy')?.textContent).toContain('Candidato sin verificar');
    expect(page.querySelector('.build-slot.has-item .slot-copy')?.textContent).toContain('changchiyou-wildrift-gold-efficiency-items-7.3i');
    expect(page.querySelector('.champion-identity')?.textContent).toContain('league-wiki-wild-rift-champion-data');
    expect(page.querySelector('.champion-identity a')?.getAttribute('href')).toBe(championEnvelope.sourceUrl);
    expect(page.querySelector('.picker-item')).toBeNull();
    click(page.querySelector('.evidence-disclosure summary')!);
    expect(page.querySelector('.evidence-disclosure')?.textContent).toContain('Los cambios exclusivos de pasivas están excluidos por la fuente');
    expect(page.querySelector('.evidence-disclosure')?.textContent).toContain('Guiding Light');
    expect(page.querySelector('.evidence-disclosure')?.textContent).toContain('Sacrifice');
    expect(page.querySelector('.evidence-disclosure')?.textContent).toContain('no están incluidos ni verificados');
    expect(page.querySelector('.evidence-disclosure')?.textContent).toContain('MIT');
    expect(page.querySelector('.evidence-disclosure')?.textContent).toContain('CC BY-SA');
    expect(page.querySelector('.efficiency-summary')?.textContent).toContain('solo descriptiva');
    expect(page.querySelector('.efficiency-summary')?.textContent).toContain('no una puntuación de rendimiento ni una recomendación');
    expect(page.querySelector('.stat-progression .progression-stat')).toBeTruthy();
    const disclosures = [...page.querySelectorAll('details')];
    disclosures.forEach((disclosure) => { if (!disclosure.open) click(disclosure.querySelector('summary')!); });
    const evidence = page.querySelector('.evidence-disclosure')!.textContent ?? '';
    expect(evidence).toContain('parche 7.3i');
    expect(evidence).toContain(`capturado el ${ITEMS_7_3I_CAPTURED_AT}`);
    expect(evidence).toContain(ITEMS_7_3I_SOURCE_REVISION);
    expect(evidence).toContain(ITEMS_7_3I_ARTIFACT_HASH);
    expect(evidence).toContain(ITEMS_7_3I_PARSER_SCHEMA_VERSION);
    expect(page.querySelector('.evidence-disclosure a')?.getAttribute('href')).toBe(ITEMS_7_3I_SOURCE_URL);
    expect(evidence).toContain('parche de estadísticas no declarado');
    expect(evidence).toContain(championEnvelope.capturedAt);
    expect(evidence).toContain('la publicación de instantáneas verificadas sigue bloqueada');
    expect(page.textContent).toContain('no valida recetas, compras legales durante la partida ni la calidad de juego');
    expect(page.textContent).toContain('no se modelan escalado por crecimiento');
  });

  it('[t_c213e376] S3 preserves the source passive name in excluded stat evidence', () => {
    const page = mountConstructor('/WildRiftTrainer/');
    click(page.querySelector('[aria-label*="Añadir objeto desde la posición 1; se añadirá a la posición 1"]')!);
    const search = page.querySelector<HTMLInputElement>('#item-search')!;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(search, "Youmuu's Ghostblade");
      search.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const item = page.querySelector<HTMLElement>('.picker-item')!;
    expect(item.querySelector('b')?.textContent).toBe("Youmuu's Ghostblade");
    click(item.querySelector('button')!);
    const disclosure = page.querySelector('.champion-delta summary')!;
    click(disclosure);
    expect(page.querySelector('.excluded-stat-rows')?.textContent).toContain("Armor Penetration +15 · pasiva de origen: Slice");
  });

  it('[t_c213e376] S1 labels Mortal Reminder armor penetration in Spanish', () => {
    const page = mountConstructor('/WildRiftTrainer/');
    click(page.querySelector('[aria-label*="Añadir objeto desde la posición 1;"]')!);
    const search = page.querySelector<HTMLInputElement>('#item-search')!;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(search, 'Mortal Reminder');
      search.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const item = page.querySelector<HTMLElement>('.picker-item')!;
    click(item.querySelector('button')!);
    const penetration = page.querySelector<HTMLElement>('.progression-stat[aria-label="Progresión de Penetración de armadura"]');
    expect(penetration?.textContent).toContain('+30%');
  });

  it('[t_d8931712] S3 presents only candidate results while verified publication is blocked', () => {
    const page = mountConstructor('/WildRiftTrainer/');
    click(page.querySelector('[aria-label*="Añadir objeto desde la posición 1;"]')!);
    const eligibleItem = page.querySelector<HTMLElement>('.picker-item');
    const itemName = eligibleItem?.querySelector('b')?.textContent;
    expect(itemName).toBeTruthy();
    click(eligibleItem!.querySelector('button')!);
    const disclosure = [...page.querySelectorAll('summary')].find((summary) => summary.textContent?.includes('Fuentes, estado candidato'));
    expect(disclosure).toBeTruthy();
    click(disclosure!);
    expect(page.textContent).toContain('la publicación de instantáneas verificadas sigue bloqueada');
    expect(page.querySelector('.candidate-pill')?.textContent).toContain('Datos candidatos · sin verificar');
    expect(page.querySelector('.evidence-disclosure')?.textContent).not.toMatch(/verified snapshot published/i);
  });
});

describe('Candidate build interactions', () => {
  it('[t_ba79603d] S4 preserves filtering, ordered edits, summaries and disclosures', async () => {
    const page = mountConstructor('/WildRiftTrainer/');
    click(page.querySelector('[aria-label*="Añadir objeto desde la posición 1;"]')!);
    const dialog = page.querySelector<HTMLElement>('[role="dialog"]')!;
    const category = dialog.querySelector<HTMLSelectElement>('#item-category')!;
    const rawCategory = category.options[1].value;
    expect(category.options[1].textContent).not.toBe(rawCategory);
    act(() => { category.value = rawCategory; category.dispatchEvent(new Event('change', { bubbles: true })); });
    expect(category.value).toBe(rawCategory);
    expect(dialog.querySelectorAll('.picker-item').length).toBeGreaterThan(0);
    const search = dialog.querySelector<HTMLInputElement>('#item-search')!;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(search, 'Botas');
      search.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(dialog.querySelector('.picker-count')?.textContent).toContain('0 resultados');
    act(() => { dialog.querySelector<HTMLButtonElement>('.clear-filters')!.click(); });
    const boots = [...category.options].find((option) => option.textContent === 'Botas')!;
    act(() => { category.value = boots.value; category.dispatchEvent(new Event('change', { bubbles: true })); });
    expect(dialog.querySelectorAll('.picker-item')).toHaveLength(11);
    act(() => { dialog.querySelector<HTMLButtonElement>('.clear-filters')!.click(); });
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(search, 'no existe este objeto');
      search.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(dialog.querySelector('.picker-empty')?.textContent).toContain('No hay objetos coincidentes');
    expect(dialog.querySelector('.picker-count')?.textContent).toContain('0 resultados');
    act(() => { dialog.querySelector<HTMLButtonElement>('.clear-filters')!.click(); });
    expect(dialog.querySelectorAll('.picker-item')).toHaveLength(40);
    expect(dialog.querySelector('.picker-count')?.textContent).toMatch(/\d+ resultados · se muestran 40 \(límite de 40\)/);
    const firstItem = dialog.querySelector<HTMLElement>('.picker-item:not(:has(button:disabled))')!;
    const firstName = firstItem.querySelector('b')!.textContent!;
    click(firstItem.querySelector('button')!);
    expect(page.querySelector('#build-heading')?.textContent).toContain('1/6');
    const firstScore = page.querySelector('.efficiency-summary strong')?.textContent;
    expect(page.querySelector('.sr-only')?.textContent).toContain(`añadido a la posición 1`);
    const laterEmptySlot = page.querySelector<HTMLButtonElement>('.build-slots li:nth-child(4) .add-slot')!;
    expect(laterEmptySlot.getAttribute('aria-label')).toContain('se añadirá a la posición 2');
    click(laterEmptySlot);
    expect(page.querySelector('.picker-header .section-kicker')?.textContent).toBe('AÑADIR A LA POSICIÓN 2');
    expect(page.querySelector<HTMLButtonElement>(`[aria-label="${firstName} ya está seleccionado"]`)?.disabled).toBe(true);
    expect(page.querySelector('.sr-only')?.textContent).not.toContain('resultados');
    expect(page.querySelector('.picker-count')?.getAttribute('role')).toBe('status');
    expect(page.querySelector('.picker-count')?.textContent).toMatch(/resultados/);
    const secondItem = page.querySelector<HTMLElement>('.picker-item:not(:has(button:disabled))')!;
    const secondName = secondItem.querySelector('b')!.textContent!;
    click(secondItem.querySelector('button')!);
    await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
    expect(document.activeElement).toBe(page.querySelector('[aria-label*="Añadir objeto desde la posición 3;"]'));
    expect(page.querySelector('.sr-only')?.textContent).toContain('añadido a la posición 2');
    const completedScore = page.querySelector('.efficiency-summary strong')?.textContent;
    const firstPrefixBeforeMove = page.querySelector('.build-slot.has-item .slot-copy small:last-child')?.textContent;
    expect(completedScore).not.toBe(firstScore);
    let populated = [...page.querySelectorAll('.build-slot.has-item')];
    expect(populated).toHaveLength(2);
    click(populated[1].querySelector('[aria-label^="Subir "]')!);
    populated = [...page.querySelectorAll('.build-slot.has-item')];
    expect(populated[0].textContent).toContain(secondName);
    expect(page.querySelector('.efficiency-summary strong')?.textContent).toBe(completedScore);
    expect(page.querySelector('.build-slot.has-item .slot-copy small:nth-of-type(2)')?.textContent).not.toBe(firstPrefixBeforeMove);
    click(page.querySelector('[aria-label^="Quitar "]')!);
    expect(page.querySelectorAll('.build-slot.has-item')).toHaveLength(1);
    expect(populated.some((slot) => slot.textContent?.includes(firstName))).toBe(true);
    while (page.querySelectorAll('.build-slot.has-item').length < 6) {
      const position = page.querySelectorAll('.build-slot.has-item').length + 1;
      click(page.querySelector(`[aria-label*="Añadir objeto desde la posición ${position};"]`)!);
      click(page.querySelector<HTMLElement>('.picker-item:not(:has(button:disabled))')!.querySelector('button')!);
    }
    await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
    expect(page.querySelector('#build-heading')?.textContent).toContain('6/6');
    expect((document.activeElement as HTMLButtonElement).disabled).toBe(false);
    expect((document.activeElement as HTMLButtonElement).getAttribute('aria-label')).toMatch(/^(Bajar|Quitar) /);
  });

  it('[t_ba79603d] S4 preserves keyboard open, Escape, focus return and Spanish feedback', async () => {
    const page = mountConstructor('/WildRiftTrainer/');
    const opener = page.querySelector<HTMLButtonElement>('[aria-label*="Añadir objeto desde la posición 1; se añadirá a la posición 1"]')!;
    click(opener);
    const dialog = page.querySelector<HTMLElement>('[role="dialog"]')!;
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.querySelector('h2')?.textContent).toBe('Elige un objeto');
    expect(dialog.querySelector<HTMLButtonElement>('.picker-close')?.getAttribute('aria-label')).toBe('Cerrar selector de objetos');
    const search = dialog.querySelector<HTMLInputElement>('#item-search')!;
    expect(search.labels?.[0]?.textContent).toContain('Buscar objetos por nombre');
    expect(dialog.querySelector('.picker-search-help')?.textContent).toContain('usa el filtro de categoría');
    expect(document.activeElement).toBe(search);
    const controls = [...dialog.querySelectorAll<HTMLElement>('button:not(:disabled), input, select, a[href]')];
    const sourceLink = dialog.querySelector<HTMLAnchorElement>('.picker-candidate-note a')!;
    const first = controls[0];
    expect(first).toBe(sourceLink);
    expect(controls.indexOf(sourceLink)).toBeLessThan(controls.indexOf(dialog.querySelector('.picker-close')!));
    const last = controls.at(-1)!;
    last.focus();
    act(() => { last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })); });
    expect(document.activeElement).toBe(sourceLink);
    first.focus();
    act(() => { first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true })); });
    expect(document.activeElement).toBe(last);
    const close = dialog.querySelector<HTMLButtonElement>('.picker-close')!;
    close.focus();
    act(() => { close.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true })); });
    expect(document.activeElement).toBe(sourceLink);
    act(() => { dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
    expect(page.querySelector('[role="dialog"]')).toBeNull();
    await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
    expect(document.activeElement).toBe(opener);
    click(opener);
    click(page.querySelector<HTMLButtonElement>('.picker-close')!);
    await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
    expect(page.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('[t_c213e376] S2 keeps the primary add action visible in its accessible name', () => {
    const page = mountConstructor('/WildRiftTrainer/');
    const primary = page.querySelector<HTMLButtonElement>('.add-slot-next')!;
    expect(primary.getAttribute('aria-label')).toContain('Añadir siguiente');
    expect(primary.getAttribute('aria-label')).toContain('se añadirá a la posición 1');
  });

  it('[t_c213e376] S2 explains append position when a later empty slot opens the picker', () => {
    const page = mountConstructor('/WildRiftTrainer/');
    const fourthSlotOpener = page.querySelector<HTMLButtonElement>('.build-slots li:nth-child(4) .add-slot')!;
    expect(fourthSlotOpener.getAttribute('aria-label')).toContain('se añadirá a la posición 1');
    click(fourthSlotOpener);
    expect(page.querySelector('.picker-header .section-kicker')?.textContent).toBe('AÑADIR A LA POSICIÓN 1');
    expect(page.querySelector<HTMLButtonElement>('.picker-item button:not(:disabled)')?.getAttribute('aria-label')).toContain('se añadirá a la posición 1');
    expect(page.querySelector('.sr-only')?.textContent).not.toContain('resultados');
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
