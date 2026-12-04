// Seção 1: dados de economia do poe.ninja (PoE2) dentro do app, via proxy local com cache.
import { api, esc, state, fmtNum, fmtPrice, fmtDate, sparkline, changeCell, leagueSelect, setLeague } from '../lib/util.js';
import { linkForNinjaLine } from '../lib/trade.js';

let current = { type: 'Currency', q: '', sort: 'value', dir: -1 };
try { current.type = localStorage.getItem('hub.ninjaType') || 'Currency'; } catch {}

export async function render(el) {
  const ex = state.meta.exchangeTypes || {};
  const it = state.meta.itemTypes || {};
  el.innerHTML = `
    <div class="head">
      <div>
        <h1>Economia — poe.ninja</h1>
        <p class="muted">Preços agregados pelo poe.ninja para PoE2. Cache local de ${state.meta.cacheMinutes ?? 30} min (o poe.ninja atualiza o PoE2 ~1x por hora).</p>
      </div>
      <div class="toolbar">${leagueSelect()}</div>
    </div>
    <h3 class="muted small">Moedas e itens em bulk</h3>
    <div class="chips" id="ex-chips">${Object.entries(ex).map(([k, v]) => `<button class="chip ${k === current.type ? 'on' : ''}" data-type="${k}">${esc(v)}</button>`).join('')}</div>
    <h3 class="muted small" style="margin-top:12px">Itens únicos</h3>
    <div class="chips" id="it-chips">${Object.entries(it).map(([k, v]) => `<button class="chip ${k === current.type ? 'on' : ''}" data-type="${k}">${esc(v)}</button>`).join('')}</div>
    <div class="toolbar">
      <input type="search" id="q" placeholder="Filtrar por nome…" value="${esc(current.q)}" style="min-width:240px">
      <span id="info" class="muted small"></span>
    </div>
    <div id="table"><div class="loading">Carregando…</div></div>
    <p class="muted small" style="margin-top:10px">Fonte: <a href="https://poe.ninja/poe2/economy" target="_blank" rel="noopener">poe.ninja</a>. O botão “Trade” só abre o site oficial numa busca pronta — nada é consultado automaticamente.</p>`;

  el.querySelectorAll('.chip').forEach(b => b.onclick = () => {
    current.type = b.dataset.type;
    try { localStorage.setItem('hub.ninjaType', current.type); } catch {}
    el.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b));
    load(el);
  });
  el.querySelector('#q').oninput = (e) => { current.q = e.target.value; draw(el); };
  el.querySelector('[data-league]').onchange = (e) => { setLeague(e.target.value); load(el); };
  await load(el);
}

let data = null;

async function load(el) {
  el.querySelector('#table').innerHTML = '<div class="loading">Buscando no poe.ninja (ou no cache local)…</div>';
  try {
    data = await api(`/api/ninja/overview?league=${encodeURIComponent(state.league)}&type=${current.type}`);
    if (current.type === 'Currency') state.rates = data.rates;
    draw(el);
  } catch (e) {
    el.querySelector('#table').innerHTML = `<div class="note">Não foi possível carregar: ${esc(e.message)}</div>`;
  }
}

function draw(el) {
  if (!data) return;
  const rates = data.rates;
  const q = current.q.trim().toLowerCase();
  let rows = data.lines.filter(l => !q || `${l.name} ${l.baseType}`.toLowerCase().includes(q));
  const key = current.sort;
  rows.sort((a, b) => {
    const va = a[key] ?? -Infinity, vb = b[key] ?? -Infinity;
    return (typeof va === 'string' ? va.localeCompare(vb) : va - vb) * current.dir;
  });
  const isItem = data.lines[0]?.kind === 'item';
  const cache = { hit: 'do cache', miss: 'recém-buscado', revalidated: 'revalidado', stale: 'cache antigo (poe.ninja fora do ar?)' }[data.cache] || '';
  el.querySelector('#info').textContent = `${rows.length} itens · atualizado ${fmtDate(new Date(data.fetchedAt).toISOString())} (${cache}) · 1 div = ${fmtNum(rates.exalted, 0)} ex`;

  const th = (k, label, cls = '') => `<th class="${cls}" data-sort="${k}">${label}${current.sort === k ? (current.dir < 0 ? ' ▾' : ' ▴') : ''}</th>`;
  el.querySelector('#table').innerHTML = rows.length ? `
    <div class="table-wrap"><table>
      <thead><tr>
        ${th('name', 'Item')}
        ${th('value', 'Preço', 'num')}
        ${th('value', 'Em divine', 'num')}
        ${th('change', 'Variação 7d', 'num')}
        <th>Tendência</th>
        ${isItem ? th('listings', 'Anúncios', 'num') : th('volume', 'Volume (div)', 'num')}
        <th></th>
      </tr></thead>
      <tbody>${rows.map(l => `
        <tr>
          <td><div class="item">${l.icon ? `<img src="${esc(l.icon)}" alt="" loading="lazy">` : ''}<div>${esc(l.name)}${isItem && l.baseType ? `<div class="muted small">${esc(l.baseType)}${l.corrupted ? ' · corrompido' : ''}</div>` : ''}</div></div></td>
          <td class="num">${fmtPrice(l.value, rates)}</td>
          <td class="num muted">${fmtNum(l.value)}</td>
          <td class="num">${changeCell(l.change)}</td>
          <td>${sparkline(l.spark)}</td>
          <td class="num">${isItem ? fmtNum(l.listings, 0) : fmtNum(l.volume, 0)}</td>
          <td><a href="${esc(linkForNinjaLine(state.league, l))}" target="_blank" rel="noopener">Trade ↗</a></td>
        </tr>`).join('')}
      </tbody></table></div>` : '<div class="empty">Nada encontrado.</div>';

  el.querySelectorAll('th[data-sort]').forEach(h => h.onclick = () => {
    const k = h.dataset.sort;
    current.dir = current.sort === k ? -current.dir : (k === 'name' ? 1 : -1);
    current.sort = k;
    draw(el);
  });
}
