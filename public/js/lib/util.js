export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export async function api(path, opts = {}) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Erro ${res.status}`);
  return data;
}

/** <img> do ícone do poe.ninja, servido pelo cache local do app. */
export function iconImg(url, size = 28) {
  if (!url) return `<span style="display:inline-block;width:${size}px"></span>`;
  return `<img src="/api/icon?u=${encodeURIComponent(url)}" alt="" loading="lazy" width="${size}" height="${size}" style="object-fit:contain">`;
}

export function fmtNum(v, digits) {
  if (v == null || Number.isNaN(v)) return '—';
  const d = digits ?? (Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 1 ? 2 : 4);
  return Number(v).toLocaleString('pt-BR', { maximumFractionDigits: d, minimumFractionDigits: 0 });
}

/** Valor em divine -> texto mostrando divine e exalted. */
export function fmtPrice(divValue, rates) {
  if (divValue == null) return '—';
  const ex = rates?.exalted ? divValue * rates.exalted : null;
  if (divValue >= 1 || ex == null) return `${fmtNum(divValue)} div`;
  return `${fmtNum(ex, ex >= 10 ? 0 : 1)} ex`;
}

export function toDivine(amount, currency, rates) {
  if (amount == null) return null;
  if (currency === 'divine') return amount;
  if (rates?.[currency]) return amount / rates[currency];
  return null;
}

export function fmtDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

export function sparkline(data) {
  const pts = (data || []).map((v, i) => [i, v]).filter(([, v]) => v != null);
  if (pts.length < 2) return '';
  const ys = pts.map(p => p[1]);
  const min = Math.min(...ys), max = Math.max(...ys), span = max - min || 1;
  const n = (data.length - 1) || 1;
  const d = pts.map(([i, v], k) => `${k ? 'L' : 'M'}${(i / n * 78 + 1).toFixed(1)},${(20 - (v - min) / span * 18).toFixed(1)}`).join(' ');
  const last = ys[ys.length - 1];
  return `<svg class="spark" viewBox="0 0 80 22" aria-hidden="true"><path d="${d}" fill="none" stroke="${last >= 0 ? 'var(--good)' : 'var(--bad)'}" stroke-width="1.5"/></svg>`;
}

export function changeCell(v) {
  if (v == null) return '<span class="muted">—</span>';
  const cls = v > 0 ? 'up' : v < 0 ? 'down' : 'muted';
  return `<span class="${cls}">${v > 0 ? '+' : ''}${fmtNum(v, 1)}%</span>`;
}

export function setLeague(id) {
  state.league = id;
  state.rates = null;
  try { localStorage.setItem('hub.league', id); } catch {}
  const b = document.getElementById('league-badge');
  if (b) b.textContent = id;
}

export function leagueSelect() {
  return `<select data-league aria-label="Liga">${(state.meta?.leagues || []).map(l => `<option ${l.id === state.league ? 'selected' : ''}>${esc(l.id)}</option>`).join('')}</select>`;
}

/** Taxas (divine -> exalted/chaos) da liga atual, a partir do overview de Currency (cacheado). */
export async function getRates() {
  if (state.rates) return state.rates;
  const d = await api(`/api/ninja/overview?league=${encodeURIComponent(state.league)}&type=Currency`);
  state.rates = d.rates || {};
  return state.rates;
}

export const state = {
  meta: null,
  league: null,
  rates: null,
  get user() { try { return localStorage.getItem('hub.user') || ''; } catch { return ''; } },
  set user(v) { try { localStorage.setItem('hub.user', v); } catch {} },
};
