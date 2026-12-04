// Renderiza seções definidas em data/sections.json que ainda não têm tela própria.
import { api, esc } from '../lib/util.js';

let sourcesCache = null;

export async function render(el, sec) {
  sourcesCache ??= (await api('/api/data/sources').catch(() => ({ sources: [] }))).sources;
  const srcs = (sec.sources || []).map(id => sourcesCache.find(s => s.id === id)).filter(Boolean);
  el.innerHTML = `
    <div class="head"><div>
      <h1>${esc(sec.title)} ${sec.status !== 'ativo' ? '<span class="pill warn">em breve</span>' : ''}</h1>
      <p class="muted">${esc(sec.summary)}</p>
    </div></div>
    <div class="grid">
      <div class="card"><h3>${sec.status === 'ativo' ? 'Itens' : 'O que vai ter aqui'}</h3><ul class="clean">${sec.planned.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>
      <div class="card"><h3>Fontes</h3><ul class="clean">${srcs.map(s => `<li>${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>` : esc(s.name)} <span class="muted small">— ${esc(s.access)}</span></li>`).join('') || '<li class="muted">—</li>'}</ul></div>
    </div>
    ${sec.status !== 'ativo' ? `<div class="note info small">Para preencher, peça ao Claude: <i>“preencha a seção ${esc(sec.title)}”</i>. A definição desta seção está em <code>data/sections.json</code> (id <code>${esc(sec.id)}</code>).</div>` : ''}`;
}
