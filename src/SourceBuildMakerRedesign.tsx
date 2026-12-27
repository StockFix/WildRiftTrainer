import { useEffect, useMemo, useRef, useState } from 'react';
import championEnvelope from '../operator/candidates/champion-wiki-candidates.json';
import itemEnvelope from './data/demo-items-7-3b-candidates.json';
import artIndex from './data/demo-item-art-index.json';
import championArtIndex from './data/demo-champion-art-index.json';
import statIconIndex from './data/demo-stat-icon-index.json';
import { STAT_ICON_SOURCES } from './data/stat-icon-sources';
import { ITEMS_7_3B_ARTIFACT_BYTES, ITEMS_7_3B_ARTIFACT_HASH, ITEMS_7_3B_CAPTURED_AT, ITEMS_7_3B_PARSER_SCHEMA_VERSION, ITEMS_7_3B_SOURCE_REVISION, ITEMS_7_3B_SOURCE_URL } from './data/items-7-3b-source';
import { addSourceBuildItem, candidateItemsFromEnvelope, isSourceBoot, moveSourceBuildItem, prioritizedChampionBaseStats, removeSourceBuildItem, searchSourceItems, selectableCompletedCandidates, sourceBuildEfficiency, sourceBuildReadiness, sourceEfficiencyEvidence, sourceEfficiencyPercent, sourceRecordStats, sourceStatCoverage, sourceStatProgressions, type SourceBuildChampion, type SourceBuildItem, type StatProgression } from './source-build-model';
import { championCandidateSchema } from './import/candidate-schemas';

const allCandidateItems = candidateItemsFromEnvelope(itemEnvelope);
const items = selectableCompletedCandidates(allCandidateItems);
const champions = championEnvelope.records.map((entry) => championCandidateSchema.parse(entry));
type ArtRecord = { file: string; sha256: string; bytes: number } | { unavailable: string };
const itemArt = (artIndex as unknown as { items: Record<string, ArtRecord> }).items;
const championArt = (championArtIndex as unknown as { champions: Record<string, { file: string; bytes: number; mimeType: string; sha256: string; sourcePage: string } | { unavailable: string }> }).champions;
const statArt = (statIconIndex as { icons: Record<string, { file: string } | { unavailable: string }> }).icons;
const itemArtModules = import.meta.glob('./data/item-art/*', { eager: true, import: 'default', query: '?url' }) as Record<string, string>;
const championArtModules = import.meta.glob('./data/champion-art/*', { eager: true, import: 'default', query: '?url' }) as Record<string, string>;
const statArtModules = import.meta.glob('./data/stat-icons/*', { eager: true, import: 'default', query: '?url' }) as Record<string, string>;
const statAliases: Record<string, string> = { health: 'Max Health', mana: 'Max Mana', healthRegen: '% Health Regen', manaRegen: '% Mana Regeneration', armor: 'Armor', magicResist: 'Magic Resistance', attackDamage: 'Attack Damage', attackSpeed: '% Attack Speed', attackSpeedRatio: 'Attack Speed', moveSpeed: 'Move Speed' };
const statLabels: Record<string, string> = { health: 'Max health', mana: 'Max mana', armor: 'Armor', magicResist: 'Magic resistance', healthRegen: 'Health regeneration', manaRegen: 'Mana regeneration', attackDamage: 'Attack damage', attackSpeed: 'Attack speed', attackSpeedRatio: 'Attack speed ratio', attackRange: 'Attack range', moveSpeed: 'Movement speed' };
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
  return <section className="progression-stat" aria-label={`${progression.label} progression`}>
    <header><span className="progression-stat-name"><span className="redesign-stat-icon">{icon && <img src={icon} alt="" aria-hidden="true" />}</span><b>{progression.label}</b></span><span>{progression.unit === 'percent' ? 'item-declared percentage points' : 'nominal flat source values'}</span></header>
    <ol>{progression.steps.map((step) => <li key={`${step.itemId}-${step.prefix}`}>
      <small>Prefix {step.prefix} · {step.itemName}</small>
      <div><span>Base <b>{step.base === null ? 'unavailable' : step.base}</b></span><span className="progression-delta">Item <b>{step.itemDelta > 0 ? '+' : ''}{step.itemDelta}{suffix}</b></span>{progression.unit === 'percent' ? <><span>Declared sum <b>{step.cumulativeDelta > 0 ? '+' : ''}{step.cumulativeDelta}%</b></span><span>Effective total <b>unavailable</b></span></> : <span className="progression-total">Prefix total <b>{step.nominalTotal === null ? 'unavailable · champion base field missing' : step.nominalTotal}</b></span>}</div>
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
  const excludedRows = build.flatMap((item) => sourceRecordStats(item).filter((row) => row.excluded).map((row) => ({ item: item.name, ...row })));
  const malformedRows = build.flatMap((item) => ({ item: item.name, count: sourceStatCoverage(item).malformedRows })).filter((entry) => entry.count > 0);
  useEffect(() => { if (pickerSlot !== null) searchInput.current?.focus(); }, [pickerSlot]);
  const closePicker = (restoreTo?: HTMLElement | null) => { setPickerSlot(null); setSearch(''); setCategory('All categories'); requestAnimationFrame(() => (restoreTo ?? openButton.current)?.focus()); };
  const add = (item: SourceBuildItem) => {
    if (build.some((entry) => entry.id === item.id)) { setAnnouncement(`${item.name} is already in this build.`); return; }
    if (build.length >= 6) return;
    setBuild((current) => addSourceBuildItem(current, item));
    setAnnouncement(`${item.name} added to slot ${build.length + 1}.`);
    closePicker(document.querySelector(`[aria-label="Add item to slot ${build.length + 2}"]`) ?? document.querySelector('[aria-label^="Move "]'));
  };
  const stateText = readiness.status === 'ready' ? 'Locally complete · 1 boots + 5 unique completed candidates' : readiness.status === 'not-selectable' ? 'Invalid · contains non-selectable candidate' : readiness.status === 'missing-boot' ? 'Six slots · add exactly one boots-category item' : readiness.status === 'multiple-boots' ? 'Invalid · duplicate item or multiple boots' : build.length === 0 ? 'Start your build · add an item' : `In progress · ${build.length} of 6 items`;
  const open = (slot: number, button: HTMLButtonElement) => { openButton.current = button; setPickerSlot(slot); };
  return <>
    <a className="skip-link" href="#builder">Skip to main content</a>
    <header className="topbar"><a className="brand" href="#builder"><span className="brand-mark">WR</span><span>Wild Rift <b>Trainer</b></span></a><nav><a href="#builder">Build lab</a><a href="#sources">Evidence</a></nav><span className="patch-badge">PATCH 7.3b</span></header>
    <main className="shell redesigned-shell" id="builder" tabIndex={-1}>
      <div className="redesign-heading"><div><h1>Plan your <em>six-slot build</em></h1></div><span className="candidate-pill">Candidate preview · unverified</span></div>
      <p className="redesign-subtitle">Source-reported item efficiency; not an in-game recommendation.</p>
      <div className="redesign-layout">
        <section className="redesign-champion" aria-labelledby="champion-heading">
          <div className="section-kicker"><span>01 / CHAMPION</span><span>Patch not specified for champion capture</span></div>
          <label htmlFor="champion-select">Champion<select id="champion-select" value={champion?.id ?? ''} onChange={(event) => setChampionId(event.target.value)}>{champions.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label>
          {champion && <div className="champion-identity"><img src={championImage(champion.id)} alt={`${champion.name} portrait`} /><div><h2 id="champion-heading">{champion.name}</h2><p>{champion.roles.join(' · ') || 'Role unavailable'} <span>·</span> {champion.resourceType ?? 'Resource unavailable'}</p><small>Captured community data · not patch-verified</small></div></div>}
          <div className="champion-stat-grid" aria-label="Champion base stats">{champion && prioritizedChampionBaseStats(champion.baseStats).map(([key, value]) => <Stat key={key} type={statAliases[key] ?? key} label={statLabels[key] ?? key} value={value} />)}</div>
          <details className="captured-stats"><summary>All captured champion fields <span>Base + unscaled growth values</span></summary><div className="champion-stat-grid">{champion && Object.entries(champion.baseStats ?? {}).map(([key, value]) => <Stat key={`base-${key}`} type={statAliases[key] ?? key} label={`${statLabels[key] ?? key} · base`} value={value} />)}{champion && Object.entries(champion.growthStats ?? {}).map(([key, value]) => <Stat key={`growth-${key}`} type={statAliases[key] ?? key} label={`${statLabels[key] ?? key} · growth`} value={value} />)}</div><p>Growth is shown as captured; it is not level-scaled. Source capture has no asserted patch.</p></details>
        </section>
        <section className="redesign-build" aria-labelledby="build-heading">
          <div className="build-title-row"><div><p className="section-kicker">02 / PURCHASE PATH</p><h2 id="build-heading">Your build <span>{build.length}/6</span></h2></div><strong className={`readiness-badge readiness-${readiness.status}`}>{stateText}</strong></div>
          <p className="build-completion-note">Local slot/completed-candidate condition only; it does not validate recipes, game-time purchase legality, or gameplay optimality.</p>
          <p className="slot-continuation-cue">Six slots total · slots 4–6 continue below</p>
          <ol className="build-slots">{Array.from({ length: 6 }, (_, index) => { const item = build[index]; return <li key={item ? `${item.id}-${index}` : `empty-${index}`} className={item ? 'build-slot has-item' : 'build-slot empty-build-slot'}><span className="slot-number">{String(index + 1).padStart(2, '0')}</span>{item ? <><img src={itemImage(item)} alt="" /><span className="slot-copy"><b>{item.name}</b><small>{item.cost}g · {item.category ?? 'Category unavailable'}{isSourceBoot(item) ? ' · boots' : ''}</small><small>Item {sourceEfficiencyPercent(item)?.toFixed(2) ?? '—'}% · prefix {sourceBuildEfficiency(build.slice(0, index + 1))?.toFixed(2) ?? 'unavailable'}%</small></span><span className="slot-actions"><button type="button" aria-label={`Move ${item.name} up`} onClick={() => setBuild((current) => moveSourceBuildItem(current, index, -1))} disabled={index === 0}>↑</button><button type="button" aria-label={`Move ${item.name} down`} onClick={() => setBuild((current) => moveSourceBuildItem(current, index, 1))} disabled={index === build.length - 1}>↓</button><button type="button" aria-label={`Remove ${item.name}`} onClick={() => { setBuild((current) => removeSourceBuildItem(current, index)); setAnnouncement(`${item.name} removed.`); }}>×</button></span></> : <><span className="empty-slot-copy"><b>Open slot</b>{index === 0 && <small>Start with an item</small>}</span><button type="button" className="add-slot" aria-label={`Add item to slot ${index + 1}`} onClick={(event) => open(index, event.currentTarget)}><svg className="add-item-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5zM4 7.5l8 4.6 8-4.6M12 12.1V21"/><path d="M17.5 11.5v5m-2.5-2.5h5"/></svg><span>Add item</span></button></>}</li>; })}</ol>
          <div className="efficiency-summary"><div><span>FINAL SET EFFICIENCY</span><strong>{build.length === 0 ? 'Add items to calculate' : efficiency === null ? 'Unavailable · source amount missing' : `${efficiency.toFixed(2)}%`}</strong><small>Cost-weighted source-reported stat amount · descriptive only</small><details className="efficiency-explanation"><summary>How this is calculated</summary><p>Σ(cost × source amount) / Σ(cost), using source-reported candidate values. The final-set score is order-independent; purchase-prefix values follow the order above. Descriptive source evidence only—not a gameplay-performance score or recommendation.</p></details></div><div className="set-mark" aria-hidden="true">Σ</div></div>
          <p className="path-note">Prefix values follow the order above. Reordering changes the prefix path, not the final set score.</p>
          <section className="stat-progression" aria-labelledby="progression-heading"><div className="progression-heading"><div><p className="section-kicker">03 / STAT PATH</p><h3 id="progression-heading">What each purchase adds</h3></div><small>Ordered prefixes · separate from gold efficiency</small></div>
            {build.length === 0 ? <p className="progression-empty">Champion base is shown at left. Add an item to see its declared stat delta and prefix arithmetic.</p> : visibleProgressions.length === 0 ? <p className="progression-empty">No supported direct stat rows in the selected items. Excluded or unmapped values are not treated as zero.</p> : <div className="progression-rows">{visibleProgressions.map((progression) => <StatProgressionRow key={`${progression.key}-${progression.unit}`} progression={progression} />)}</div>}
            <details className="champion-delta"><summary>All stat channels, source types &amp; coverage</summary>
              {sortedProgressions.slice(5).map((progression) => <StatProgressionRow key={`${progression.key}-${progression.unit}`} progression={progression} />)}
              {progressions.length > 0 && <p>Source row types: <code>{[...new Set(progressions.flatMap((entry) => entry.sourceTypes))].join(', ')}</code>. Flat arithmetic is nominal and same-key only. Percent composition is unavailable because a patch-aligned Wild Rift stacking/conversion/cap rule is not verified.</p>}
              {excludedRows.length > 0 && <div className="excluded-stat-rows"><b>Excluded from numeric progression</b>{excludedRows.map((row, index) => <p key={`${row.item}-${row.type}-${index}`}>{row.item} · {row.type} +{row.value}: {row.reason}</p>)}</div>}
              {malformedRows.length > 0 && <div className="excluded-stat-rows"><b>Unparsed source-stat rows · excluded</b>{malformedRows.map((row) => <p key={row.item}>{row.item}: {row.count} row(s) have missing/malformed type or value.</p>)}</div>}
              {build.length > 0 && progressions.length === 0 && excludedRows.length === 0 && <p>No recognized direct stat channels were declared by the selected items.</p>}
              <p>Champion capture has no asserted patch. Missing base fields remain unavailable; no growth scaling, conversion, synergy, combat optimum, or recommendation is modeled.</p>
            </details>
          </section>
        </section>
      </div>
      <section className="evidence-disclosure" id="sources"><details><summary>Source, candidate status &amp; limitations</summary><p><b>Items:</b> frozen Patch 7.3b candidate · captured {ITEMS_7_3B_CAPTURED_AT} · revision {ITEMS_7_3B_SOURCE_REVISION} · {ITEMS_7_3B_ARTIFACT_BYTES.toLocaleString()} bytes · SHA-256 <code>{ITEMS_7_3B_ARTIFACT_HASH}</code> · parser/schema {ITEMS_7_3B_PARSER_SCHEMA_VERSION}. <a href={ITEMS_7_3B_SOURCE_URL} target="_blank" rel="noreferrer">Pinned source</a>.</p><p><b>Champion:</b> community capture {championEnvelope.capturedAt}, with no patch asserted; not verified. No item recipes, game-time effects, synergy, opponent context, or gameplay optimum are modeled. This candidate preview is hosted separately from the verified-snapshot application; publication of verified snapshots remains blocked.</p></details></section>
    </main><footer>Wild Rift Trainer · Not an official Riot Games product</footer>
    <p className="sr-only" aria-live="polite" aria-atomic="true">{announcement}{pickerSlot !== null ? ` ${filteredResults.length} matches · ${results.length} shown (40-result limit).` : ''}</p>
    {pickerSlot !== null && <div className="picker-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closePicker(); }}><section className="item-picker" role="dialog" aria-modal="true" aria-labelledby="picker-title" onKeyDown={(event) => { if (event.key === 'Escape') closePicker(); if (event.key === 'Tab') { const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input, select')]; const first = controls[0]; const last = controls.at(-1); if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); } } }}><header className="picker-header"><div><p className="section-kicker">ADD TO SLOT {pickerSlot + 1}</p><h2 id="picker-title">Choose an item</h2></div><button type="button" className="picker-close" aria-label="Close item picker" onClick={() => closePicker()}>×</button></header><label className="picker-search-label" htmlFor="item-search">Search items by name or category<input ref={searchInput} id="item-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Try ‘Infinity Orb’" /></label><div className="picker-filter-row"><label htmlFor="item-category">Category</label><select id="item-category" value={category} onChange={(event) => setCategory(event.target.value)}><option>All categories</option>{categories.map((value) => <option key={value}>{value}</option>)}</select><button type="button" className="clear-filters" onClick={() => { setSearch(''); setCategory('All categories'); searchInput.current?.focus(); }}>Clear</button></div><p className="picker-count" role="status">{filteredResults.length} matches · {results.length} shown (40-result limit){category !== 'All categories' ? ` · ${category}` : ''}</p><div className="picker-results">{results.map((item) => { const index = items.findIndex((entry) => entry.id === item.id); const selected = build.some((entry) => entry.id === item.id); const source = sourceEfficiencyEvidence(item); return <article className="picker-item" key={`${item.id}-${index}`}><img src={itemImage(item)} alt="" /><div><b>{item.name}</b><small>{item.category ?? 'Category unavailable'} · {item.cost} source gold{isSourceBoot(item) ? ' · boots category' : ''}</small><small>Source amount: {typeof source.amount === 'string' ? source.amount : 'Unavailable'} · item efficiency {sourceEfficiencyPercent(item)?.toFixed(2) ?? '—'}%</small></div><button type="button" onClick={() => add(item)} disabled={selected || build.length >= 6} aria-label={selected ? `${item.name} already selected` : `Add ${item.name} to slot ${pickerSlot + 1}`}>{selected ? 'Added' : 'Add'}</button></article>; })}{results.length === 0 && <p className="picker-empty">No matching items. Try another name or clear filters.</p>}</div><p className="picker-footer">Unique items only · one source-classified boots item is required for a ready build.</p></section></div>}
  </>;
}
