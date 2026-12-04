import { api, esc, iconImg, state, fmtNum, fmtPrice, changeCell, getRates } from '../lib/util.js';
import { linkForNinjaLine } from '../lib/trade.js';

export async function render(el) {
  el.innerHTML = `
    <div class="head"><div>
      <h1>Início</h1>
      <p class="muted">Liga: <b>${esc(state.league)}</b> · visão rápida do mercado</p>
    </div></div>
    <div class="grid" id="kpis"><div class="loading">Carregando…</div></div>
    <h2>Maiores altas e quedas (Currency, 7 dias)</h2>
    <div class="grid" id="movers"></div>
    <h2>Atalhos</h2>
    <div class="grid">
      <a class="card" href="#/ninja" style="text-decoration:none;color:inherit"><h3>Economia (poe.ninja)</h3><p class="muted small">Currency, omens, essências, runas, únicos…</p></a>
      <a class="card" href="#/bulk" style="text-decoration:none;color:inherit"><h3>Bulk & Serviços (TFT)</h3><p class="muted small">Importe anúncios do Discord e compare com o mercado.</p></a>
      <a class="card" href="#/fontes" style="text-decoration:none;color:inherit"><h3>Fontes</h3><p class="muted small">Sites de consulta e o que é permitido em cada um.</p></a>
      <a class="card" href="#/historico" style="text-decoration:none;color:inherit"><h3>Histórico & Backups</h3><p class="muted small">Quem mudou o quê, checkpoints e como voltar.</p></a>
    </div>
    ${state.meta.contactSet ? '' : '<div class="note small">Configure seu contato em <code>config.local.json</code> (campo <code>contact</code>) — o poe.ninja pede um contato no User-Agent de apps que usam a API.</div>'}`;

  try {
    const rates = await getRates();
    const cur = await api(`/api/ninja/overview?league=${encodeURIComponent(state.league)}&type=Currency`);
    const tft = await api('/api/tft/entries');
    el.querySelector('#kpis').innerHTML = `
      <div class="card"><div class="muted small">1 Divine Orb</div><div class="stat">${fmtNum(rates.exalted, 0)} ex</div></div>
      <div class="card"><div class="muted small">1 Divine Orb</div><div class="stat">${fmtNum(rates.chaos, 1)} chaos</div></div>
      <div class="card"><div class="muted small">Itens de currency acompanhados</div><div class="stat">${cur.lines.length}</div></div>
      <div class="card"><div class="muted small">Anúncios TFT salvos</div><div class="stat">${tft.entries.length}</div></div>`;
    const liquid = cur.lines.filter(l => l.change != null && (l.volume ?? 0) >= 5);
    const ups = [...liquid].sort((a, b) => b.change - a.change).slice(0, 5);
    const downs = [...liquid].sort((a, b) => a.change - b.change).slice(0, 5);
    const list = (arr) => `<ul class="clean" style="list-style:none;padding:0">${arr.map(l => `<li class="item">${iconImg(l.icon, 22)}<span><a href="${esc(linkForNinjaLine(state.league, l))}" target="_blank" rel="noopener">${esc(l.name)}</a> — ${fmtPrice(l.value, rates)} ${changeCell(l.change)}</span></li>`).join('')}</ul>`;
    el.querySelector('#movers').innerHTML = `<div class="card"><h3>Altas</h3>${list(ups)}</div><div class="card"><h3>Quedas</h3>${list(downs)}</div>`;
  } catch (e) {
    el.querySelector('#kpis').innerHTML = `<div class="note">Sem dados do poe.ninja agora: ${esc(e.message)}</div>`;
  }
}
