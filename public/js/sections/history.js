import { api, esc, fmtDate } from '../lib/util.js';

export async function render(el) {
  const h = await api('/api/history');
  if (!h.repo) {
    el.innerHTML = `<h1>Histórico & Backups</h1><div class="note">Esta pasta ainda não é um repositório Git. Rode <code>git init</code> (veja o README).</div>`;
    return;
  }
  el.innerHTML = `
    <div class="head"><div>
      <h1>Histórico & Backups</h1>
      <p class="muted">Cada alteração (sua, do seu amigo ou de qualquer Claude) vira um commit. Checkpoints são pontos seguros para voltar.</p>
    </div></div>
    ${h.dirty ? `<div class="note small">Há ${h.dirty} arquivo(s) alterado(s) ainda sem commit nesta máquina.</div>` : ''}
    <div class="grid">
      <div class="card">
        <h3>Como voltar no tempo</h3>
        <ul class="clean small">
          <li>Criar checkpoint: <code>.\\scripts\\checkpoint.ps1 "antes de mexer nos farms"</code></li>
          <li>Ver como estava: <code>git show &lt;hash&gt;</code></li>
          <li>Desfazer um commit: <code>.\\scripts\\rollback.ps1 &lt;hash&gt;</code></li>
          <li>Voltar tudo a um checkpoint: <code>.\\scripts\\rollback.ps1 -To checkpoint-...</code></li>
          <li>Backup .zip fora do Git: <code>.\\scripts\\backup.ps1</code></li>
        </ul>
        <p class="small muted">O rollback cria um commit novo que desfaz as mudanças — nada é apagado do histórico.</p>
      </div>
      <div class="card"><h3>Checkpoints</h3>${h.checkpoints.length ? `<ul class="clean small">${h.checkpoints.map(c => `<li><code>${esc(c.name)}</code> — ${esc(c.subject || '')} <span class="muted">${fmtDate(c.date)}</span></li>`).join('')}</ul>` : '<p class="muted small">Nenhum ainda.</p>'}</div>
    </div>
    <h2>Últimas alterações</h2>
    <div class="table-wrap"><table>
      <thead><tr><th>Quando</th><th>Quem</th><th>O quê</th><th>Commit</th></tr></thead>
      <tbody>${h.commits.map(c => `<tr><td class="small">${fmtDate(c.date)}</td><td>${esc(c.author)}</td><td>${esc(c.subject)} ${c.tags.map(t => `<span class="pill good">${esc(t)}</span>`).join(' ')}</td><td class="mono">${esc(c.hash)}</td></tr>`).join('')}</tbody>
    </table></div>`;
}
