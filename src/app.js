import { calculateBuild, calculateItemEfficiency, rankBuilds } from './domain.js';
import { builds, items, patch, valueTable } from './fixtures.js';

const byId = (id) => document.getElementById(id);
const money = (value) => `${value.toLocaleString('en-US')} gold`;
const itemById = (id) => items.find((item) => item.id === id);
let selectedItems = [];

function renderBuild() {
  byId('build-list').innerHTML = selectedItems.length
    ? selectedItems.map((item, index) => `<li><span>${index + 1}. ${item.name}</span><button class="remove" data-index="${index}" aria-label="Remove ${item.name}">Remove</button></li>`).join('')
    : '<li class="muted">Your build is empty.</li>';
  const result = calculateBuild(selectedItems, valueTable);
  byId('build-result').innerHTML = `<h3>Calculation</h3><div class="metric"><span>Status</span><strong>${result.status}</strong></div><div class="metric"><span>Total cost</span><strong>${money(result.cost)}</strong></div><div class="metric"><span>Explicit stat value</span><strong>${money(result.statValue)}</strong></div><div class="metric"><span>Gold efficiency</span><strong>${result.efficiency == null ? 'Partial' : `${result.efficiency}%`}</strong></div>${result.warnings.map((warning) => `<p class="warning">${warning}</p>`).join('')}`;
  document.querySelectorAll('.remove').forEach((button) => button.addEventListener('click', () => { selectedItems.splice(Number(button.dataset.index), 1); renderBuild(); }));
}

function renderCatalog() {
  byId('item-grid').innerHTML = items.map((item) => { const result = calculateItemEfficiency(item, valueTable); return `<article class="item-card"><h3>${item.name}</h3><p>${money(item.cost)} · ${item.tags.join(', ')}</p><p class="item-value">${result.value == null ? 'Partial' : `${result.value}%`}</p><p>Raw gold efficiency</p></article>`; }).join('');
}

function renderExplorer() {
  const minimumGames = Number(byId('minimum-games').value) || 0;
  byId('build-table').innerHTML = rankBuilds(builds, { minimumGames }).map((build) => `<tr><td><strong>${build.items.map((id) => itemById(id).name).join(' → ')}</strong>${build.eligible ? '' : '<br><span class="warning">Below selected sample</span>'}</td><td>${build.games.toLocaleString('en-US')}</td><td class="win-rate">${build.winRate}%</td><td>${build.source}</td></tr>`).join('');
}

document.querySelectorAll('.tab').forEach((tab) => tab.addEventListener('click', () => { document.querySelectorAll('.tab,.view').forEach((element) => element.classList.remove('active')); tab.classList.add('active'); byId(tab.dataset.view).classList.add('active'); }));
byId('item-select').innerHTML = items.map((item) => `<option value="${item.id}">${item.name} — ${money(item.cost)}</option>`).join('');
byId('add-item').addEventListener('click', () => { selectedItems.push(itemById(byId('item-select').value)); renderBuild(); });
byId('clear-build').addEventListener('click', () => { selectedItems = []; renderBuild(); });
byId('minimum-games').addEventListener('input', renderExplorer);
byId('patch-label').textContent = patch.label;
byId('source-label').textContent = patch.source;
byId('capture-label').textContent = patch.capturedAt;
renderBuild(); renderCatalog(); renderExplorer();
