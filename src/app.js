const byId = (id) => document.getElementById(id);
const state = { catalog: null, view: 'champions', query: '', role: 'All', sort: 'featured', champion: null, build: [] };
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const itemCategory = (item) => item.category.replace(/ items?$/i, '').replace(/\b\w/g, (letter) => letter.toUpperCase());

function championCard(champion) {
  const roles = champion.roles.length ? champion.roles : ['Champion'];
  return `<article class="catalog-card" data-name="${escapeHtml(champion.name)}"><div class="portrait-wrap"><img loading="lazy" src="${champion.icon}" alt="${escapeHtml(champion.name)} icon" onerror="this.onerror=null;this.src='./assets/item-placeholder.svg'" /><div class="portrait-fade"></div></div><div class="card-body"><h3 class="card-title">${escapeHtml(champion.name)}</h3><p class="card-subtitle">${escapeHtml(champion.alias)}</p><div class="card-meta">${roles.slice(0, 3).map((role) => `<span class="tag">${escapeHtml(role)}</span>`).join('')}</div></div></article>`;
}

function itemCard(item) {
  const efficiency = item.efficiency ? `<span class="item-eff">${escapeHtml(item.efficiency)}</span>` : '';
  const stats = item.stats.slice(0, 2).map((stat) => `${escapeHtml(stat.name)} ${escapeHtml(stat.value)}`).join(' · ');
  return `<article class="catalog-card" data-name="${escapeHtml(item.name)}"><div class="portrait-wrap item-image"><img loading="lazy" src="${item.image || './assets/item-placeholder.svg'}" alt="${escapeHtml(item.name)} icon" onerror="this.onerror=null;this.src='./assets/item-placeholder.svg'" /></div><div class="card-body"><h3 class="card-title">${escapeHtml(item.name)}</h3><p class="card-subtitle">${escapeHtml(itemCategory(item))}</p><p class="item-price">${Number(item.cost).toLocaleString('en-US')} gold${efficiency}</p><p class="card-subtitle">${escapeHtml(stats || 'Passive or active effect')}</p></div></article>`;
}

function renderPlanner() {
  const tools = byId('planner-tools');
  tools.hidden = !state.champion;
  byId('planner-choose').hidden = Boolean(state.champion);
  if (!state.champion) return;
  byId('planner-item-select').innerHTML = state.catalog.items.map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)} — ${Number(item.cost).toLocaleString('en-US')} gold</option>`).join('');
  const total = state.build.reduce((sum, item) => sum + Number(item.cost), 0);
  byId('planner-build').innerHTML = state.build.length ? `${state.build.map((item) => `<span class="build-pill">${escapeHtml(item.name)}</span>`).join('')}<span class="build-pill">${total.toLocaleString('en-US')} gold</span>` : '<span class="card-subtitle">No items selected yet.</span>';
}

function render() {
  const { champions, items } = state.catalog;
  const source = state.view === 'champions' ? champions : items;
  const filtered = source.filter((entry) => {
    const queryMatch = !state.query || entry.name.toLowerCase().includes(state.query.toLowerCase());
    const roleMatch = state.view === 'items' || state.role === 'All' || entry.roles.includes(state.role);
    return queryMatch && roleMatch;
  }).sort((left, right) => state.sort === 'az' ? left.name.localeCompare(right.name) : 0);
  byId('cards').innerHTML = filtered.length ? filtered.map(state.view === 'champions' ? championCard : itemCard).join('') : '<div class="empty">No records match these filters.</div>';
  byId('result-count').textContent = `${filtered.length} shown`;
  byId('view-title').textContent = state.view === 'champions' ? (state.role === 'All' ? 'All champions' : `${state.role} champions`) : 'All items';
  byId('view-eyebrow').textContent = state.view === 'champions' ? 'Champion index' : 'Item catalog';
  byId('role-filters').style.display = state.view === 'champions' ? '' : 'none';
  document.querySelectorAll('.side-link').forEach((button) => button.classList.toggle('active', button.dataset.view === state.view));
  document.querySelectorAll('.topnav a').forEach((link) => link.classList.toggle('active', (state.view === 'items' && link.getAttribute('href') === '#items') || (state.view === 'champions' && link.getAttribute('href') === '#champions')));
  renderPlanner();
}

async function init() {
  try {
    const response = await fetch('./data/catalog.json');
    if (!response.ok) throw new Error(`Catalog request failed with ${response.status}`);
    state.catalog = await response.json();
    byId('champion-count').textContent = state.catalog.champions.length;
    byId('item-count').textContent = state.catalog.items.length;
    byId('patch-label').textContent = state.catalog.patch;
    byId('footer-patch').textContent = state.catalog.patch;
    document.querySelector('.hero-card small').textContent = `${state.catalog.champions.length} champions · ${state.catalog.items.length} items`;
    render();
  } catch (error) {
    byId('cards').innerHTML = `<div class="empty">Catalog unavailable. ${escapeHtml(error.message)}</div>`;
  }
}

document.querySelectorAll('.side-link').forEach((button) => button.addEventListener('click', () => { state.view = button.dataset.view; state.role = 'All'; document.querySelectorAll('.filter-chip').forEach((chip) => chip.classList.toggle('active', chip.dataset.role === 'All')); render(); }));
document.querySelectorAll('.filter-chip').forEach((button) => button.addEventListener('click', () => { state.role = button.dataset.role; document.querySelectorAll('.filter-chip').forEach((chip) => chip.classList.toggle('active', chip === button)); render(); }));
document.querySelectorAll('.sort').forEach((button) => button.addEventListener('click', () => { state.sort = button.dataset.sort; document.querySelectorAll('.sort').forEach((sort) => sort.classList.toggle('active', sort === button)); render(); }));
document.querySelectorAll('.topnav a').forEach((link) => link.addEventListener('click', (event) => { const href = link.getAttribute('href'); if (!state.catalog) return; event.preventDefault(); if (href === '#planner') { document.getElementById('planner').scrollIntoView({ behavior: 'smooth' }); return; } const targetView = href === '#items' ? 'items' : 'champions'; state.view = targetView; state.role = 'All'; document.querySelectorAll('.filter-chip').forEach((chip) => chip.classList.toggle('active', chip.dataset.role === 'All')); render(); document.getElementById('items').scrollIntoView({ behavior: 'smooth' }); }));
byId('cards').addEventListener('click', (event) => { const card = event.target.closest('.catalog-card'); if (!card || state.view !== 'champions') return; state.champion = card.dataset.name; state.build = []; byId('planner-title').textContent = `Build planner · ${card.dataset.name}`; byId('planner-copy').textContent = `Select an ordered item path for ${card.dataset.name}. The patch and item source stay visible in the catalog.`; render(); document.getElementById('planner').scrollIntoView({ behavior: 'smooth' }); });
byId('planner-add').addEventListener('click', () => { const item = state.catalog.items.find((candidate) => candidate.id === byId('planner-item-select').value); if (item && state.build.length < 6) { state.build.push(item); renderPlanner(); } });
byId('planner-choose').addEventListener('click', () => { state.view = 'champions'; render(); });
byId('search').addEventListener('input', (event) => { state.query = event.target.value.trim(); render(); });
init();
