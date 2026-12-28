import { useEffect, useMemo, useRef, useState } from 'react';
import packageMetadata from '../package.json';
import championEnvelope from '../operator/candidates/champion-wiki-candidates-7-3i.json';
import itemEnvelope from './data/demo-items-7-3i-candidates.json';
import artIndex from './data/demo-item-art-7-3i-index.json';
import championArtIndex from './data/demo-champion-art-index.json';
import statIconIndex from './data/demo-stat-icon-index.json';
import { STAT_ICON_SOURCES } from './data/stat-icon-sources';
import { ITEMS_7_3I_PARSER_SCHEMA_VERSION } from './data/items-7-3i-source';
import { PINNED_ITEMS_MIT_LICENSE } from './data/pinned-items-mit-license';
import { addSourceBuildItem, currentCandidateItemsFromEnvelope, isSourceBoot, moveSourceBuildItem, prioritizedChampionBaseStats, removeSourceBuildItem, searchSourceItems, selectableCompletedCandidates, sourceBuildEfficiency, sourceBuildReadiness, sourceEfficiencyEvidence, sourceEfficiencyPercent, sourceRecordStats, sourceStatCoverage, sourceStatProgressions, type SourceBuildChampion, type SourceBuildItem, type StatProgression } from './source-build-model';
import { championCandidateSchema } from './import/candidate-schemas';
import { displayCategory, displayItemAdded, displayItemRemoved, displayReason, displayResource, displayResultCount, displayRole, displayStatLabel, displayStatState } from './source-build-copy-es';

const allCandidateItems = currentCandidateItemsFromEnvelope(itemEnvelope);
const items = selectableCompletedCandidates(allCandidateItems);
const champions = championEnvelope.records.map((entry) => championCandidateSchema.parse(entry));
const patchId = '7.3i';
const provenance = { itemSource: itemEnvelope.source, championSource: championEnvelope, status: 'candidate' as const };
type ArtRecord = { file: string; sha256: string; bytes: number } | { unavailable: string };
const itemArt = (artIndex as unknown as { items: Record<string, ArtRecord> }).items;
const championArt = (championArtIndex as unknown as { champions: Record<string, { file: string; bytes: number; mimeType: string; sha256: string; sourcePage: string } | { unavailable: string }> }).champions;
const statArt = (statIconIndex as { icons: Record<string, { file: string } | { unavailable: string }> }).icons;
const itemArtModules = import.meta.glob('./data/item-art/*', { eager: true, import: 'default', query: '?url' }) as Record<string, string>;
const championArtModules = import.meta.glob('./data/champion-art/*', { eager: true, import: 'default', query: '?url' }) as Record<string, string>;
const statArtModules = import.meta.glob('./data/stat-icons/*', { eager: true, import: 'default', query: '?url' }) as Record<string, string>;
const statAliases: Record<string, string> = { health: 'Max Health', mana: 'Max Mana', healthRegen: '% Health Regen', manaRegen: '% Mana Regeneration', armor: 'Armor', magicResist: 'Magic Resistance', attackDamage: 'Attack Damage', attackSpeed: '% Attack Speed', attackSpeedRatio: 'Attack Speed', moveSpeed: 'Move Speed' };
const statLabels: Record<string, string> = { health: displayStatLabel('health'), mana: displayStatLabel('mana'), armor: displayStatLabel('armor'), magicResist: displayStatLabel('magicResist'), healthRegen: displayStatLabel('healthRegen'), manaRegen: displayStatLabel('manaRegen'), attackDamage: displayStatLabel('attackDamage'), attackSpeed: displayStatLabel('attackSpeed'), attackSpeedRatio: displayStatLabel('attackSpeedRatio'), attackRange: displayStatLabel('attackRange'), moveSpeed: displayStatLabel('moveSpeed') };
function iconFor(type: string) {
  const url = STAT_ICON_SOURCES[type]; const record = url ? statArt[url] : undefined;
  return record && 'file' in record ? Object.entries(statArtModules).find(([path]) => path.endsWith(record.file.replace('./', '/')))?.[1] : undefined;
}
function Stat({ type, label, value }: { type: string; label: string; value: unknown }) {
  const icon = iconFor(type);
  return <span className="redesign-stat"><span className="redesign-stat-icon">{icon && <img src={icon} alt="" aria-hidden="true" />}</span><span className="redesign-stat-label">{label}</span><b>{String(value)}</b></span>;
}
function itemImage(item: SourceBuildItem) {
  const url = item.sourceRecord?.image; const record = typeof url === 'string' ? itemArt[url] : undefined;
  if (!record || !('file' in record)) return `${import.meta.env.BASE_URL}assets/item-placeholder.svg`;
  return Object.entries(itemArtModules).find(([path]) => path.endsWith(record.file.replace('./', '/')))?.[1] ?? `${import.meta.env.BASE_URL}assets/item-placeholder.svg`;
}
function championImage(id: string) {
  const record = championArt[id];
  if (!record || !('file' in record)) return `${import.meta.env.BASE_URL}assets/item-placeholder.svg`;
  return Object.entries(championArtModules).find(([path]) => path.endsWith(record.file.replace('./', '/')))?.[1] ?? `${import.meta.env.BASE_URL}assets/item-placeholder.svg`;
}

function StatProgressionRow({ progression }: { progression: StatProgression }) {
  const suffix = progression.unit === 'percent' ? '%' : '';
  const icon = iconFor(progression.sourceType);
  return <section className="progression-stat" aria-label={`Progresión de ${displayStatLabel(progression.key)}`}>
    <header><span className="progression-stat-name"><span className="redesign-stat-icon">{icon && <img src={icon} alt="" aria-hidden="true" />}</span><b>{displayStatLabel(progression.key)}</b></span><span>{progression.unit === 'percent' ? 'puntos porcentuales declarados por el objeto' : 'valores nominales directos de origen'}</span></header>
    <ol>{progression.steps.map((step) => <li key={`${step.itemId}-${step.prefix}`}>
      <small>Compra {step.prefix} · {step.itemName}</small>
      <div><span>Base <b>{displayStatState(step.base)}</b></span><span className="progression-delta">Objeto <b>{step.itemDelta > 0 ? '+' : ''}{step.itemDelta}{suffix}</b></span>{progression.unit === 'percent' ? <><span>Suma declarada <b>{step.cumulativeDelta > 0 ? '+' : ''}{step.cumulativeDelta}%</b></span><span>Total efectivo <b>No disponible</b></span></> : <span className="progression-total">Total del tramo <b>{step.nominalTotal === null ? 'No disponible · falta el campo base del campeón' : step.nominalTotal}</b></span>}</div>
    </li>)}</ol>
  </section>;
}

export function SourceBuildMakerRedesign() {
  const [championId, setChampionId] = useState(champions[0]?.id ?? '');
  const [build, setBuild] = useState<SourceBuildItem[]>([]);
  const [pickerSlot, setPickerSlot] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All categories');
  const [announcement, setAnnouncement] = useState('');
  const openButton = useRef<HTMLButtonElement | null>(null);
  const searchInput = useRef<HTMLInputElement | null>(null);
  const addSlotButtons = useRef<Array<HTMLButtonElement | null>>([]);
  const moveButtons = useRef<Array<HTMLButtonElement | null>>([]);
  const champion: SourceBuildChampion | undefined = champions.find((entry) => entry.id === championId) ?? champions[0];
  const filteredResults = useMemo(() => searchSourceItems(items, search).filter((item) => category === 'All categories' || item.category === category), [search, category]);
  const results = filteredResults.slice(0, 40);
  const categories = useMemo(() => [...new Set(items.map((item) => item.category).filter((value): value is string => Boolean(value)))].sort(), []);
  const readiness = sourceBuildReadiness(build);
  const efficiency = sourceBuildEfficiency(build);
  const progressions = champion ? sourceStatProgressions(champion, build) : [];
  const priorityKeys = ['attackDamage', 'health', 'armor', 'magicResist', 'abilityPower', 'abilityHaste', 'attackSpeedPercent', 'criticalChancePercent', 'moveSpeedPercent', 'moveSpeed'];
  const sortedProgressions = [...progressions].sort((left, right) => {
    const leftOrder = priorityKeys.indexOf(left.key); const rightOrder = priorityKeys.indexOf(right.key);
    return (leftOrder < 0 ? priorityKeys.length : leftOrder) - (rightOrder < 0 ? priorityKeys.length : rightOrder);
  });
  const visibleProgressions = sortedProgressions.slice(0, 5);
  const excludedRows = build.flatMap((item) => sourceRecordStats(item).filter((row) => row.excluded).map((row) => {
    const sourceRows = item.sourceRecord?.stats;
    const source = Array.isArray(sourceRows) ? sourceRows.find((entry) => entry && typeof entry === 'object' && 'type' in entry && entry.type === row.type && 'value' in entry && entry.value === row.value) : undefined;
    const passive = source && typeof source === 'object' && 'passive' in source && typeof source.passive === 'string' ? source.passive : undefined;
    return { item: item.name, ...row, passive };
  }));
  const malformedRows = build.flatMap((item) => ({ item: item.name, count: sourceStatCoverage(item).malformedRows })).filter((entry) => entry.count > 0);
  useEffect(() => { if (pickerSlot !== null) searchInput.current?.focus(); }, [pickerSlot]);
  const closePicker = (restoreTo?: HTMLElement | null) => { setPickerSlot(null); setSearch(''); setCategory('All categories'); requestAnimationFrame(() => (restoreTo ?? openButton.current)?.focus()); };
  const add = (item: SourceBuildItem) => {
    if (build.some((entry) => entry.id === item.id)) { setAnnouncement(`${item.name} ya está en esta configuración.`); return; }
    if (build.length >= 6) return;
    setBuild((current) => addSourceBuildItem(current, item));
    setAnnouncement(displayItemAdded(item.name, build.length + 1));
    closePicker(addSlotButtons.current[build.length + 1] ?? moveButtons.current[0]);
  };
  const stateText = readiness.status === 'ready' ? 'Completa localmente · 1 bota + 5 objetos completados y únicos' : readiness.status === 'not-selectable' ? 'No válido · contiene un candidato no seleccionable' : readiness.status === 'missing-boot' ? 'Seis posiciones · añade exactamente una bota' : readiness.status === 'multiple-boots' ? 'No válido · objeto duplicado o varias botas' : build.length === 0 ? 'Empieza tu configuración · añade un objeto' : `En curso · ${build.length} de 6 objetos`;
  const open = (slot: number, button: HTMLButtonElement) => { openButton.current = button; setPickerSlot(slot); };
  const championPanel = <section className="redesign-champion" aria-labelledby="champion-heading">
    <div className="section-kicker"><span>01 / CAMPEÓN</span><span>La captura del campeón no especifica parche</span></div>
    <label htmlFor="champion-select">Campeón<select id="champion-select" value={champion?.id ?? ''} onChange={(event) => setChampionId(event.target.value)}>{champions.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label>
    {champion && <div className="champion-identity"><img src={championImage(champion.id)} alt={`Retrato de ${champion.name}`} /><div><h2 id="champion-heading">{champion.name}</h2><p>{champion.roles.length ? champion.roles.map(displayRole).join(' · ') : 'Rol no disponible'} <span>·</span> {displayResource(champion.resourceType)}</p><small>Datos candidatos · sin verificar · {provenance.championSource.sourceId} · <a href={provenance.championSource.sourceUrl} target="_blank" rel="noreferrer">ver fuente</a></small></div></div>}
    <div className="champion-stat-grid" aria-label="Estadísticas base del campeón">{champion && prioritizedChampionBaseStats(champion.baseStats).map(([key, value]) => <Stat key={key} type={statAliases[key] ?? key} label={statLabels[key] ?? displayStatLabel(key)} value={value} />)}</div>
    <details className="captured-stats"><summary>Todos los campos capturados del campeón <span>Base + crecimiento sin escalar</span></summary><div className="champion-stat-grid">{champion && Object.entries(champion.baseStats ?? {}).map(([key, value]) => <Stat key={`base-${key}`} type={statAliases[key] ?? key} label={`${statLabels[key] ?? displayStatLabel(key)} · base`} value={value} />)}{champion && Object.entries(champion.growthStats ?? {}).map(([key, value]) => <Stat key={`growth-${key}`} type={statAliases[key] ?? key} label={`${statLabels[key] ?? displayStatLabel(key)} · crecimiento`} value={value} />)}</div><p>El crecimiento se muestra tal como se capturó; no está escalado por nivel. La captura de origen no indica parche.</p></details>
  </section>;
  return <>
    <a className="skip-link" href="#builder">Saltar al contenido principal</a>
    <header className="topbar"><a className="brand" href="#builder"><span className="brand-mark">WR</span><span>Wild Rift <b>Trainer</b></span></a><nav aria-label="Navegación principal"><a href="#builder">Creador de configuraciones</a><a href="#sources">Fuentes y límites</a></nav><span className="patch-badge">PARCHE {patchId}</span></header>
    <main className="shell redesigned-shell" id="builder" tabIndex={-1}>
      <div className="redesign-heading"><div><h1>Planifica tu <em>configuración de seis objetos</em></h1></div><span className="candidate-pill">Datos candidatos · sin verificar</span></div>
      <p className="redesign-subtitle">Eficiencia de objetos según la fuente; no es una recomendación para la partida.</p>
      <div className="redesign-layout">
        <section className="redesign-build" aria-labelledby="build-heading">
          <div className="build-title-row"><div><p className="section-kicker">02 / ORDEN DE COMPRA</p><h2 id="build-heading">Tu configuración <span>{build.length}/6</span></h2></div><strong className={`readiness-badge readiness-${readiness.status}`}>{stateText}</strong></div>
          <p className="build-completion-note">Esta condición local de posiciones y objetos completados no valida recetas, compras legales durante la partida ni la calidad de juego.</p>
          <p className="slot-continuation-cue">Seis posiciones · las posiciones 4–6 continúan abajo</p>
          <ol className="build-slots" aria-label="Seis posiciones de objetos">{Array.from({ length: 6 }, (_, index) => { const item = build[index]; return <li key={item ? `${item.id}-${index}` : `empty-${index}`} className={item ? 'build-slot has-item' : 'build-slot empty-build-slot'}><span className="slot-number">{String(index + 1).padStart(2, '0')}</span>{item ? <><img src={itemImage(item)} alt="" /><span className="slot-copy"><b>{item.name}</b><small>{item.cost} de oro · {displayCategory(item.category)}{isSourceBoot(item) ? ' · botas' : ''}</small><small>Objeto {sourceEfficiencyPercent(item)?.toFixed(2) ?? '—'}% · tramo {sourceBuildEfficiency(build.slice(0, index + 1))?.toFixed(2) ?? 'no disponible'}%</small><small>Candidato sin verificar · {provenance.itemSource.sourceId} · <a href={provenance.itemSource.sourceUrl} target="_blank" rel="noreferrer">ver fuente</a> · los cambios exclusivos de pasivas no están incluidos ni verificados</small></span><span className="slot-actions"><button type="button" aria-label={`Subir ${item.name}`} onClick={() => setBuild((current) => moveSourceBuildItem(current, index, -1))} disabled={index === 0}>↑</button><button ref={(element) => { if (index === 0) moveButtons.current[0] = element; }} type="button" aria-label={`Bajar ${item.name}`} onClick={() => setBuild((current) => moveSourceBuildItem(current, index, 1))} disabled={index === build.length - 1}>↓</button><button type="button" aria-label={`Quitar ${item.name}`} onClick={() => { setBuild((current) => removeSourceBuildItem(current, index)); setAnnouncement(displayItemRemoved(item.name)); }}>×</button></span></> : <><span className="empty-slot-copy"><b>Posición vacía</b>{index === 0 && <small>Empieza con un objeto</small>}</span><button ref={(element) => { addSlotButtons.current[index] = element; }} type="button" className={`add-slot${index === build.length ? ' add-slot-next' : ''}`} aria-label={`${index === build.length ? 'Añadir siguiente; ' : ''}Añadir objeto desde la posición ${index + 1}; se añadirá a la posición ${build.length + 1}`} onClick={(event) => open(index, event.currentTarget)}><svg className="add-item-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5zM4 7.5l8 4.6 8-4.6M12 12.1V21"/><path d="M17.5 11.5v5m-2.5-2.5h5"/></svg><span>{index === build.length ? 'Añadir siguiente' : 'Añadir objeto'}</span></button></>}</li>; })}</ol>
          <div className="efficiency-summary"><div><span>EFICIENCIA DEL CONJUNTO FINAL</span><strong>{build.length === 0 ? 'Añade objetos para calcular' : efficiency === null ? 'No disponible · falta el valor de origen' : `${efficiency.toFixed(2)}%`}</strong><small>Cantidad de estadísticas de origen ponderada por coste · solo descriptiva</small><details className="efficiency-explanation"><summary>Cómo se calcula</summary><p>Σ(coste × cantidad de origen) / Σ(coste), con valores candidatos declarados por la fuente. La puntuación del conjunto final no depende del orden; los valores por tramo siguen el orden de arriba. Es evidencia descriptiva de la fuente, no una puntuación de rendimiento ni una recomendación.</p></details></div><div className="set-mark" aria-hidden="true">Σ</div></div>
          <p className="path-note">Los valores por tramo siguen el orden indicado. Reordenar cambia la secuencia, no la puntuación del conjunto final.</p>
          <section className="stat-progression" aria-labelledby="progression-heading"><div className="progression-heading"><div><p className="section-kicker">03 / SECUENCIA DE ESTADÍSTICAS</p><h3 id="progression-heading">Qué aporta cada compra</h3></div><small>Tramos ordenados · separados de la eficiencia de oro</small></div>
            {build.length === 0 ? <p className="progression-empty">Las estadísticas base del campeón están en su panel. Añade un objeto para ver sus cambios declarados y el cálculo por tramo.</p> : visibleProgressions.length === 0 ? <p className="progression-empty">Los objetos elegidos no tienen filas de estadísticas directas compatibles. Los valores excluidos o sin correspondencia no se tratan como cero.</p> : <div className="progression-rows">{visibleProgressions.map((progression) => <StatProgressionRow key={`${progression.key}-${progression.unit}`} progression={progression} />)}</div>}
            <details className="champion-delta"><summary>Todos los canales, tipos de origen y cobertura</summary>
              {sortedProgressions.slice(5).map((progression) => <StatProgressionRow key={`${progression.key}-${progression.unit}`} progression={progression} />)}
              {progressions.length > 0 && <p>Tipos de fila de origen: <code>{[...new Set(progressions.flatMap((entry) => entry.sourceTypes))].join(', ')}</code>. El cálculo plano es nominal y solo combina claves iguales. La composición porcentual no está disponible porque no se ha verificado una regla de acumulación, conversión y límites para un parche de Wild Rift.</p>}
              {excludedRows.length > 0 && <div className="excluded-stat-rows"><b>Excluido de la secuencia numérica</b>{excludedRows.map((row, index) => <p key={`${row.item}-${row.type}-${index}`}>{row.item} · {row.type} +{row.value}{row.passive ? <> · pasiva de origen: <code>{row.passive}</code></> : null}: {displayReason(row.reason)}</p>)}</div>}
              {malformedRows.length > 0 && <div className="excluded-stat-rows"><b>Filas de estadísticas de origen no interpretadas · excluidas</b>{malformedRows.map((row) => <p key={row.item}>{row.item}: {row.count} fila(s) con tipo o valor ausente o mal formado.</p>)}</div>}
              {build.length > 0 && progressions.length === 0 && excludedRows.length === 0 && <p>Los objetos elegidos no declaran canales de estadísticas directas reconocidos.</p>}
              <p>La captura del campeón no indica parche. Los campos base ausentes siguen como no disponibles; no se modelan escalado por crecimiento, conversión, sinergias, rendimiento óptimo ni recomendaciones.</p>
            </details>
          </section>
        </section>
        {championPanel}
      </div>
      <section className="evidence-disclosure" id="sources"><details><summary>Fuentes, estado candidato y limitaciones</summary><p><b>Aplicación:</b> versión {packageMetadata.version}.</p><p><b>Objetos:</b> candidato del parche {patchId} · {provenance.itemSource.sourceId} · capturado el {provenance.itemSource.capturedAt} · revisión {provenance.itemSource.revision} · {provenance.itemSource.artifactBytes.toLocaleString()} bytes · SHA-256 <code>{provenance.itemSource.artifactHash}</code> · analizador/esquema {ITEMS_7_3I_PARSER_SCHEMA_VERSION}. <a href={provenance.itemSource.sourceUrl} target="_blank" rel="noreferrer">Fuente fijada</a>. Los cambios exclusivos de pasivas están excluidos por la fuente; sus efectos no están incluidos ni verificados, como la curación de Guiding Light de Radiant Virtue y el desvío de daño de Sacrifice de Knight’s Vow.</p><p><b>Campeones:</b> candidato de {provenance.championSource.sourceId} · capturado el {provenance.championSource.capturedAt} · revisión {provenance.championSource.sourceRevision} · SHA-256 <code>{provenance.championSource.artifactHash}</code> · parche de estadísticas no declarado. La lista de identidades Riot solo se usa para comprobar nombres; no verifica estadísticas ni contexto de parche.</p><p><b>Atribución y avisos aplicables a estos datos candidatos:</b> objetos de changchiyou y colaboradores · Copyright (c) 2024 changchiyou · MIT License (<a href="https://github.com/changchiyou/wildrift-gold-efficiency/blob/557295e67e9627bb63eb1cd34dc34e2c26acfd63/LICENSE" target="_blank" rel="noreferrer">aviso de copyright y licencia íntegros</a>); datos de campeones atribuidos a colaboradores de League of Legends Wiki, sujetos al aviso CC BY-SA aplicable (<a href="https://wiki.leagueoflegends.com/en-us/League_of_Legends_Wiki:Copyrights" target="_blank" rel="noreferrer">copyright y términos</a>). Estos avisos no amplían la autorización de vista previa candidata ni autorizan otros datos de juego o ilustraciones.</p><details className="license-text"><summary>Texto íntegro de la licencia MIT de los datos de objetos</summary><pre>{PINNED_ITEMS_MIT_LICENSE}</pre></details><p>Los valores nominales de los objetos reflejan la fuente candidata y los campos ausentes o no compatibles permanecen no disponibles. No se modelan recetas, efectos durante la partida, sinergias, contexto del rival ni rendimiento óptimo. Esta vista previa candidata está alojada aparte de la aplicación de instantáneas verificadas; la publicación de instantáneas verificadas sigue bloqueada.</p></details></section>
    </main><footer>Wild Rift Trainer · No es un producto oficial de Riot Games</footer>
    <p className="sr-only" aria-live="polite" aria-atomic="true">{announcement}</p>
    {pickerSlot !== null && <div className="picker-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closePicker(); }}><section className="item-picker" role="dialog" aria-modal="true" aria-labelledby="picker-title" onKeyDown={(event) => { if (event.key === 'Escape') closePicker(); if (event.key === 'Tab') { const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input, select, a[href]')]; const first = controls[0]; const last = controls.at(-1); if (event.shiftKey && (document.activeElement === first || document.activeElement === controls[1])) { event.preventDefault(); (document.activeElement === controls[1] ? first : last)?.focus(); } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); } } }}><header className="picker-header"><div><p className="section-kicker">AÑADIR A LA POSICIÓN {build.length + 1}</p><h2 id="picker-title">Elige un objeto</h2><p className="picker-candidate-note">Candidato sin verificar · cada resultado usa {provenance.itemSource.sourceId} · <a href={provenance.itemSource.sourceUrl} target="_blank" rel="noreferrer">fuente y límites</a>. Los cambios exclusivos de pasivas no están incluidos ni verificados.</p></div><button type="button" className="picker-close" aria-label="Cerrar selector de objetos" onClick={() => closePicker()}>×</button></header><label className="picker-search-label" htmlFor="item-search">Buscar objetos por nombre<input ref={searchInput} id="item-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Prueba ‘Infinity Orb’" /></label><p className="picker-search-help">Busca por el nombre original del objeto; para categorías, usa el filtro de categoría.</p><div className="picker-filter-row"><label htmlFor="item-category">Categoría</label><select id="item-category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="All categories">Todas las categorías</option>{categories.map((value) => <option key={value} value={value}>{displayCategory(value)}</option>)}</select><button type="button" className="clear-filters" onClick={() => { setSearch(''); setCategory('All categories'); searchInput.current?.focus(); }}>Limpiar</button></div><p className="picker-count" role="status">{displayResultCount(filteredResults.length, results.length)}{category !== 'All categories' ? ` · ${displayCategory(category)}` : ''}</p><div className="picker-results">{results.map((item) => { const index = items.findIndex((entry) => entry.id === item.id); const selected = build.some((entry) => entry.id === item.id); const source = sourceEfficiencyEvidence(item); return <article className="picker-item" key={`${item.id}-${index}`}><img src={itemImage(item)} alt="" /><div><b>{item.name}</b><small>{displayCategory(item.category)} · {item.cost} de oro de origen{isSourceBoot(item) ? ' · categoría de botas' : ''}</small><small>Cantidad de origen: {typeof source.amount === 'string' ? source.amount : 'No disponible'} · eficiencia del objeto {sourceEfficiencyPercent(item)?.toFixed(2) ?? '—'}%</small><small>Candidato sin verificar · {provenance.itemSource.sourceId}</small></div><button type="button" onClick={() => add(item)} disabled={selected || build.length >= 6} aria-label={selected ? `${item.name} ya está seleccionado` : `Añadir ${item.name}; se añadirá a la posición ${build.length + 1}`}>{selected ? 'Añadido' : 'Añadir'}</button></article>; })}{results.length === 0 && <p className="picker-empty">No hay objetos coincidentes. Prueba otro nombre o limpia los filtros.</p>}</div><p className="picker-footer">Solo se permiten objetos únicos · se requiere un objeto clasificado como botas para completar la configuración.</p></section></div>}
  </>;
}
