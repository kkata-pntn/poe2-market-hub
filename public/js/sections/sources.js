import { api, esc } from '../lib/util.js';

const STATUS = { 'integrado': 'good', 'integrado (links)': 'good', 'integrado (manual)': 'good', 'futuro': 'warn' };

export async function render(el) {
  const d = await api('/api/data/sources');
  el.innerHTML = `
    <div class="head"><div>
      <h1>Fontes & Bases de Dados</h1>
      <p class="muted">Onde buscar cada tipo de informação e como usar cada fonte sem violar termos de uso. Arquivo: <code>data/sources.json</code> (atualizado em ${esc(d.updatedAt)}).</p>
    </div></div>
    <div class="src-cats">${d.categories.map(c => {
      const items = d.sources.filter(s => s.category === c.id);
      return `<section><h2>${esc(c.title)}</h2><div class="grid">${items.map(s => `
        <div class="card src">
          <h3>${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)} ↗</a>` : esc(s.name)}</h3>
          <div class="meta"><span class="pill ${STATUS[s.status] || ''}">${esc(s.status)}</span><span class="pill">${esc(s.access)}</span></div>
          <div class="small">${s.covers.map(esc).join(' · ')}</div>
          ${s.tos ? `<div class="small muted">⚖ ${esc(s.tos)}</div>` : ''}
        </div>`).join('')}</div></section>`;
    }).join('')}</div>`;
}
