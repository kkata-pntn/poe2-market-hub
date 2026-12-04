import { api, esc, state } from './lib/util.js';
import * as home from './sections/home.js';
import * as ninja from './sections/ninja.js';
import * as bulk from './sections/bulk.js';
import * as sources from './sections/sources.js';
import * as history from './sections/history.js';
import * as placeholder from './sections/placeholder.js';

// Para adicionar uma seção nova: crie public/js/sections/<nome>.js com export render(el, params)
// e registre aqui. Seções "em breve" vêm de data/sections.json (renderizadas por placeholder.js).
const ROUTES = [
  { group: 'Mercado' },
  { path: '', label: 'Início', mod: home },
  { path: 'ninja', label: 'Economia (poe.ninja)', mod: ninja },
  { path: 'bulk', label: 'Bulk & Serviços (TFT)', mod: bulk },
  { group: 'Conteúdo', dynamic: true },
  { group: 'Projeto' },
  { path: 'fontes', label: 'Fontes & Bases de Dados', mod: sources },
  { path: 'historico', label: 'Histórico & Backups', mod: history },
];

let sections = [];

function navHtml(current) {
  const out = [];
  for (const r of ROUTES) {
    if (r.group) {
      out.push(`<div class="group">${esc(r.group)}</div>`);
      if (r.dynamic) for (const s of sections) {
        out.push(`<a href="#/${s.id}" class="${current === s.id ? 'active' : ''}">${esc(s.title)}${s.status !== 'ativo' ? '<span class="tag">em breve</span>' : ''}</a>`);
      }
      continue;
    }
    out.push(`<a href="#/${r.path}" class="${current === r.path ? 'active' : ''}">${esc(r.label)}</a>`);
  }
  return out.join('');
}

async function route() {
  const [, p = '', ...rest] = (location.hash || '#/').split('/');
  document.getElementById('nav').innerHTML = navHtml(p);
  const view = document.getElementById('view');
  const r = ROUTES.find(x => x.path === p);
  const sec = sections.find(s => s.id === p);
  view.innerHTML = '<div class="loading">Carregando…</div>';
  try {
    if (r) await r.mod.render(view, rest);
    else if (sec) await placeholder.render(view, sec);
    else view.innerHTML = '<div class="empty">Seção não encontrada.</div>';
  } catch (e) {
    view.innerHTML = `<div class="note">Erro ao carregar: ${esc(e.message)}</div>`;
  }
  view.focus({ preventScroll: true });
}

async function boot() {
  try {
    state.meta = await api('/api/meta');
    let saved = null;
    try { saved = localStorage.getItem('hub.league'); } catch {}
    state.league = state.meta.leagues.some(l => l.id === saved) ? saved : state.meta.currentLeague;
    document.getElementById('league-badge').textContent = state.league;
  } catch (e) {
    document.getElementById('league-badge').textContent = 'poe.ninja indisponível';
    state.meta = { leagues: [], exchangeTypes: {}, itemTypes: {} };
    state.league = 'Forbidden Rites';
  }
  try { sections = (await api('/api/data/sections')).sections || []; } catch { sections = []; }
  window.addEventListener('hashchange', route);
  route();
}

boot();
