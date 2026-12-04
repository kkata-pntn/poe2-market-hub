// Seção 2: preços de bulk e serviços vistos no Discord The Forbidden Trove (TFT).
// IMPORTANTE (ToS do Discord): o app NÃO lê o Discord. Você copia os anúncios
// e cola aqui; o parser extrai item, quantidade e preço. Nenhum nome de usuário é salvo.
import { api, esc, iconImg, state, fmtNum, fmtPrice, fmtDate, toDivine, getRates } from '../lib/util.js';
import { parseTftText } from '../lib/tft-parser.js';
import { linkForBulkEntry, searchUrl, filtersLabel } from '../lib/trade.js';

let tab = 'lista';
let index = null;       // Map nome->linha do poe.ninja (liga atual)
let indexLeague = null;
let preview = null;
let filters = { league: 'Forbidden Rites', kind: 'bulk', q: '' };

async function loadIndex(league) {
  if (index && indexLeague === league) return index;
  const { items } = await api(`/api/ninja/index?league=${encodeURIComponent(league)}`);
  index = new Map(items.map(i => [i.name.toLowerCase(), i]));
  indexLeague = league;
  return index;
}

export async function render(el) {
  el.innerHTML = `
    <div class="head">
      <div>
        <h1>Bulk & Serviços — The Forbidden Trove</h1>
        <p class="muted">Preços de venda em bulk e de serviços anunciados no Discord TFT, comparados com o poe.ninja e com link para o trade oficial.</p>
      </div>
    </div>
    <div class="tabs" role="tablist">
      <button data-tab="lista" class="${tab === 'lista' ? 'on' : ''}">Anúncios salvos</button>
      <button data-tab="importar" class="${tab === 'importar' ? 'on' : ''}">Importar do Discord</button>
      <button data-tab="regras" class="${tab === 'regras' ? 'on' : ''}">Como funciona (ToS)</button>
    </div>
    <div id="tab"></div>`;
  el.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { tab = b.dataset.tab; render(el); });
  const t = el.querySelector('#tab');
  if (tab === 'lista') return renderList(t);
  if (tab === 'importar') return renderImport(t);
  return renderRules(t);
}

async function renderList(el) {
  const { entries } = await api('/api/tft/entries');
  const leagues = [...new Set(entries.map(e => e.league).filter(Boolean))];
  if (!leagues.includes(filters.league)) leagues.unshift(filters.league);
  el.innerHTML = `
    <div class="toolbar">
      <select id="f-league" aria-label="Liga">${leagues.map(l => `<option ${l === filters.league ? 'selected' : ''}>${esc(l)}</option>`).join('')}<option value="" ${!filters.league ? 'selected' : ''}>Todas as ligas</option></select>
      <div class="chips">
        <button class="chip ${filters.kind === 'bulk' ? 'on' : ''}" data-kind="bulk">Itens em bulk</button>
        <button class="chip ${filters.kind === 'service' ? 'on' : ''}" data-kind="service">Serviços</button>
        <button class="chip ${filters.kind === '' ? 'on' : ''}" data-kind="">Tudo</button>
      </div>
      <input type="search" id="f-q" placeholder="Filtrar…" value="${esc(filters.q)}">
    </div>
    <div id="list"></div>`;
  el.querySelector('#f-league').onchange = (e) => { filters.league = e.target.value; renderList(el); };
  el.querySelectorAll('[data-kind]').forEach(b => b.onclick = () => { filters.kind = b.dataset.kind; renderList(el); });
  el.querySelector('#f-q').oninput = (e) => { filters.q = e.target.value; drawList(el.querySelector('#list'), entries); };
  await drawList(el.querySelector('#list'), entries);
}

async function drawList(el, entries) {
  const q = filters.q.toLowerCase();
  const rows = entries.filter(e => (!filters.league || e.league === filters.league) && (!filters.kind || e.kind === filters.kind) && (!q || e.item.toLowerCase().includes(q)));
  if (!entries.length) {
    el.innerHTML = `<div class="card empty">Nenhum anúncio salvo ainda.<br>Abra a aba <b>Importar do Discord</b>, cole os anúncios do TFT e salve.</div>`;
    return;
  }
  if (!rows.length) { el.innerHTML = '<div class="empty">Nada com esses filtros.</div>'; return; }

  // Comparação com poe.ninja só faz sentido na mesma liga que o poe.ninja acompanha.
  const league = filters.league || state.league;
  const ninjaLeagues = (state.meta.leagues || []).map(l => l.id);
  let idx = null, rates = null, note = '';
  if (ninjaLeagues.includes(league)) {
    el.innerHTML = '<div class="loading">Carregando referência do poe.ninja (a primeira vez demora ~20s; depois fica em cache)…</div>';
    try { [idx, rates] = await Promise.all([loadIndex(league), getRatesFor(league)]); } catch (e) { note = `poe.ninja indisponível: ${e.message}`; }
  } else note = `O poe.ninja não acompanha a liga “${league}”, então não há comparação automática.`;

  el.innerHTML = `${note ? `<div class="note info">${esc(note)}</div>` : ''}
    <div class="table-wrap"><table>
      <thead><tr><th>Tipo</th><th>Item / serviço</th><th class="num">Qtd.</th><th class="num">Preço unit.</th><th class="num">poe.ninja</th><th class="num">Dif.</th><th>Liga</th><th>Data do post</th><th></th><th></th></tr></thead>
      <tbody>${rows.map(e => {
        const unitDiv = toDivine(e.unitPrice, e.currency, rates);
        const ref = idx?.get(e.item.toLowerCase());
        const diff = ref && unitDiv != null && ref.value ? (unitDiv / ref.value - 1) * 100 : null;
        const tradeLeague = e.league || league;
        return `<tr>
          <td><span class="pill">${e.mode}</span></td>
          <td><div class="item">${iconImg(ref?.icon)}<div>${esc(e.item)} ${e.matched ? '' : '<span class="pill" title="Não reconhecido na base do poe.ninja">?</span>'}${e.needsReview ? ' <span class="pill warn" title="Não ficou claro se o preço é por unidade ou total">revisar</span>' : ''}<div class="muted small mono" title="Texto original">${esc(e.raw)}</div></div></div></td>
          <td class="num">${e.qty ?? '—'}</td>
          <td class="num">${fmtNum(e.unitPrice)} ${esc(e.currency)}</td>
          <td class="num">${ref ? fmtPrice(ref.value, rates) : '—'}</td>
          <td class="num">${diff == null ? '—' : `<span class="${diff > 0 ? 'down' : 'up'}" title="${diff > 0 ? 'Mais caro que o poe.ninja' : 'Mais barato que o poe.ninja'}">${diff > 0 ? '+' : ''}${fmtNum(diff, 0)}%</span>`}</td>
          <td class="small">${esc(e.league || '—')}</td>
          <td class="small">${esc(e.postedAt || '—')}<div class="muted">import. ${fmtDate(e.importedAt)}${e.by ? ` · ${esc(e.by)}` : ''}</div></td>
          <td>${tradeCell(tradeLeague, e, idx)}</td>
          <td><button class="ghost small" data-del="${e.id}" title="Remover">✕</button></td>
        </tr>`;
      }).join('')}</tbody></table></div>
    <p class="muted small" style="margin-top:8px">“Dif.” compara o preço unitário anunciado com o valor do poe.ninja (verde = anúncio mais barato). Toda remoção/importação vira um commit no histórico.</p>`;
  el.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    if (!confirm('Remover este anúncio? (fica no histórico do Git, dá pra recuperar)')) return;
    await api(`/api/tft/entries?id=${b.dataset.del}`, { method: 'DELETE' });
    const fresh = (await api('/api/tft/entries')).entries;
    entries.splice(0, entries.length, ...fresh);
    drawList(el, entries);
  });
}

function tradeCell(league, e, idx) {
  if (e.kind === 'service') return '';
  const label = filtersLabel(e);
  return `<a href="${esc(linkForBulkEntry(league, e, idx))}" target="_blank" rel="noopener">Trade ↗</a>${label ? `<div class="muted small" style="white-space:nowrap">${esc(label)}</div>` : ''}`;
}

const ratesCache = new Map();
async function getRatesFor(league) {
  if (league === state.league) return getRates();
  if (!ratesCache.has(league)) ratesCache.set(league, (await api(`/api/ninja/overview?league=${encodeURIComponent(league)}&type=Currency`)).rates);
  return ratesCache.get(league);
}

async function knownNamesFor(league, status) {
  try {
    const ninjaLeague = (state.meta.leagues || []).some(l => l.id === league) ? league : state.league;
    return [...(await loadIndex(ninjaLeague)).values()].map(i => i.name);
  } catch { status.textContent = 'poe.ninja indisponível — seguindo sem reconhecimento de nomes.'; return []; }
}

async function setupBotCard(el) {
  const card = el.querySelector('#bot-card');
  let st;
  try { st = await api('/api/discord/status'); } catch (e) { st = { configured: true, error: e.message }; }
  if (!st.configured) {
    card.innerHTML = `<h3>Do servidor do grupo (bot)</h3><p class="small muted">Ainda não configurado. Siga o guia <code>docs/discord-bot.md</code>: encaminhe anúncios do TFT para um canal do seu servidor e o bot traz tudo para cá com um clique.</p>`;
    return;
  }
  if (st.error) { card.innerHTML = `<h3>Do servidor do grupo (bot)</h3><div class="note small">${esc(st.error)}</div>`; return; }
  card.innerHTML = `<h3>Do servidor do grupo (bot)</h3>
    <p class="small muted">Bot <b>${esc(st.bot)}</b> lendo <b>#${esc(st.channel)}</b>. Encaminhe anúncios do TFT para esse canal (botão direito → Encaminhar) e clique abaixo.</p>
    <div class="toolbar" style="margin:0"><button class="primary" id="bot-fetch">Buscar mensagens novas</button><button id="bot-claude" title="Lê as mensagens novas com o Claude (API paga à parte)">✦ Ler com Claude</button><span class="muted small" id="bot-status"></span></div>`;
  card.querySelector('#bot-fetch').onclick = async () => {
    const status = card.querySelector('#bot-status');
    status.textContent = 'Lendo o canal…';
    try {
      const { messages } = await api('/api/discord/messages');
      if (!messages.length) { status.textContent = 'Nenhuma mensagem nova no canal.'; return; }
      status.textContent = `${messages.length} mensagens novas · reconhecendo itens…`;
      const league = el.querySelector('#i-league').value;
      const names = await knownNamesFor(league, status);
      const entries = [], skipped = [];
      for (const m of messages) {
        const r = parseTftText(m.text, { knownNames: names, defaultLeague: league, postedAt: m.postedAt || null });
        r.entries.forEach(e => entries.push({ ...e, sourceMessageId: m.id }));
        skipped.push(...r.skipped);
      }
      preview = { entries, skipped, seenMessageIds: messages.map(m => m.id), source: 'Discord TFT (encaminhado ao servidor do grupo)' };
      status.textContent = `${messages.length} mensagens · ${entries.length} anúncios reconhecidos. Ao salvar, todas essas mensagens ficam marcadas como lidas.`;
      drawPreview(el.querySelector('#i-preview'));
    } catch (e) { status.textContent = `Erro: ${e.message}`; }
  };
  card.querySelector('#bot-claude').onclick = async () => {
    const status = card.querySelector('#bot-status');
    status.textContent = 'Lendo o canal…';
    try {
      const { messages } = await api('/api/discord/messages');
      if (!messages.length) { status.textContent = 'Nenhuma mensagem nova no canal.'; return; }
      await claudeRead(el, messages, status, { seenMessageIds: messages.map(m => m.id), source: 'Discord TFT (encaminhado ao servidor do grupo) · lido pelo Claude' });
    } catch (e) { status.textContent = `Erro: ${e.message}`; }
  };
  setupClaudeButtons(el);
}

// ---- Leitura com o Claude (opcional) ----
let claudeStatus = null;
async function setupClaudeButtons(el) {
  try { claudeStatus = claudeStatus?.configured ? claudeStatus : await api('/api/claude/status'); } catch (e) { claudeStatus = { configured: false, error: e.message }; }
  el.querySelectorAll('#bot-claude, #i-claude').forEach(b => {
    b.disabled = !claudeStatus.configured;
    b.title = claudeStatus.configured ? `Lê com o Claude (${claudeStatus.model}) — cobrado na sua conta da API da Anthropic` : `Claude não configurado: ${claudeStatus.error || ''}. Veja docs/leitura-com-claude.md`;
  });
}

async function claudeRead(el, messages, status, extra = {}) {
  const league = el.querySelector('#i-league').value;
  status.textContent = `${messages.length} mensagens · carregando nomes do poe.ninja…`;
  const knownNames = await knownNamesFor(league, status);
  status.textContent = `${messages.length} mensagens · o Claude está lendo (pode levar alguns segundos)…`;
  const r = await api('/api/claude/parse', { method: 'POST', body: JSON.stringify({ messages, knownNames, defaultLeague: league }) });
  preview = { entries: r.entries, skipped: [], ...extra };
  const low = r.entries.filter(e => e.needsReview).length;
  status.textContent = `Claude (${r.model}): ${r.entries.length} anúncios em ${messages.length} mensagens${low ? ` · ${low} para revisar` : ''} · tokens: ${fmtNum(r.usage.input)} entrada / ${fmtNum(r.usage.output)} saída.`;
  drawPreview(el.querySelector('#i-preview'));
}

function renderImport(el) {
  el.innerHTML = `
    <div class="card" id="bot-card" style="margin-bottom:12px"><div class="loading">Verificando bot…</div></div>
    <div class="note info">Ou cole manualmente: abra o canal no <b>seu</b> Discord, selecione os anúncios, copie (Ctrl+C) e cole abaixo. O app nunca usa a sua conta do Discord.</div>
    <div class="toolbar">
      <label>Liga padrão <select id="i-league">${['Forbidden Rites', 'HC Forbidden Rites', 'Runes of Aldur', 'HC Runes of Aldur', 'Standard'].map(l => `<option>${l}</option>`).join('')}</select></label>
      <label>Data dos posts <input type="date" id="i-date"></label>
      <label>Quem está importando <input id="i-by" placeholder="seu nome" value="${esc(state.user)}" style="width:140px"></label>
    </div>
    <textarea id="i-text" placeholder="Exemplo de formato aceito:
WTS Forbidden Rites SC
20x Omen of Light 3 div each
300 Exalted Orb 1 div total
Atlas completion service 15 div"></textarea>
    <div class="toolbar"><button class="primary" id="i-parse">Pré-visualizar</button><button id="i-claude">✦ Ler com Claude</button><span class="muted small" id="i-status"></span></div>
    <div id="i-preview"></div>`;
  el.querySelector('#i-parse').onclick = async () => {
    const status = el.querySelector('#i-status');
    status.textContent = 'Carregando nomes de itens do poe.ninja para reconhecer os anúncios…';
    const league = el.querySelector('#i-league').value;
    const names = await knownNamesFor(league, status);
    preview = parseTftText(el.querySelector('#i-text').value, { knownNames: names, defaultLeague: league, postedAt: el.querySelector('#i-date').value || null });
    status.textContent = `${preview.entries.length} anúncios reconhecidos · ${preview.skipped.length} linhas ignoradas`;
    drawPreview(el.querySelector('#i-preview'));
  };
  el.querySelector('#i-claude').onclick = async () => {
    const status = el.querySelector('#i-status');
    const text = el.querySelector('#i-text').value.trim();
    if (!text) { status.textContent = 'Cole algum anúncio primeiro.'; return; }
    try {
      await claudeRead(el, [{ id: 'colado', text, postedAt: el.querySelector('#i-date').value || null }], status, { source: 'Discord TFT (colado manualmente) · lido pelo Claude' });
    } catch (e) { status.textContent = `Erro: ${e.message}`; }
  };
  setupBotCard(el);
  setupClaudeButtons(el);
}

function drawPreview(el) {
  if (!preview.entries.length) {
    el.innerHTML = '<div class="empty">Nenhum preço encontrado no texto. Os anúncios precisam ter um valor tipo “3 div”, “150 ex”.</div>' +
      (preview.seenMessageIds?.length ? '<div class="toolbar"><button id="p-dismiss">Marcar essas mensagens como lidas</button></div>' : '');
    const d = el.querySelector('#p-dismiss');
    if (d) d.onclick = async () => {
      await api('/api/tft/entries', { method: 'POST', body: JSON.stringify({ entries: [], by: state.user || 'desconhecido', seenMessageIds: preview.seenMessageIds }) });
      el.innerHTML = '<div class="empty">Mensagens marcadas como lidas.</div>';
    };
    return;
  }
  el.innerHTML = `
    <div class="table-wrap"><table>
      <thead><tr><th><input type="checkbox" id="p-all" checked aria-label="Selecionar todos"></th><th>Tipo</th><th>Item / serviço</th><th class="num">Qtd.</th><th class="num">Preço</th><th>Base</th><th>Liga</th><th>Trade</th><th>Original</th></tr></thead>
      <tbody>${preview.entries.map((e, i) => `<tr>
        <td><input type="checkbox" data-i="${i}" checked></td>
        <td><select data-kind="${i}"><option value="bulk" ${e.kind === 'bulk' ? 'selected' : ''}>bulk</option><option value="service" ${e.kind === 'service' ? 'selected' : ''}>serviço</option></select></td>
        <td><div class="item">${iconImg(index?.get(e.item.toLowerCase())?.icon)}<span>${esc(e.item)} ${e.matched ? '<span class="pill good">poe.ninja</span>' : ''}${e.parsedBy === 'claude' ? ` <span class="pill${e.confidence === 'baixa' ? ' warn' : ''}" title="Lido pelo Claude · confiança ${esc(e.confidence)}">✦ ${esc(e.confidence)}</span>` : ''}${e.note ? `<br><span class="muted small">${esc(e.note)}</span>` : ''}</span></div></td>
        <td class="num">${e.qty ?? '—'}</td>
        <td class="num">${fmtNum(e.price)} ${esc(e.currency)}</td>
        <td><select data-basis="${i}"><option value="each" ${e.basis === 'each' ? 'selected' : ''}>por unidade</option><option value="total" ${e.basis === 'total' ? 'selected' : ''}>total</option><option value="unknown" ${e.basis === 'unknown' ? 'selected' : ''}>? (assumir unidade)</option></select></td>
        <td class="small">${esc(e.league || '—')}</td>
        <td>${tradeCell(e.league || state.league, e, index)}</td>
        <td class="muted small mono">${esc(e.raw)}</td>
      </tr>`).join('')}</tbody></table></div>
    ${preview.skipped.length ? `<details style="margin-top:8px"><summary class="muted small">${preview.skipped.length} linhas ignoradas</summary><pre class="mono small muted">${esc(preview.skipped.join('\n'))}</pre></details>` : ''}
    <div class="toolbar"><button class="primary" id="p-save">Salvar selecionados</button><span id="p-status" class="muted small"></span></div>`;
  el.querySelector('#p-all').onchange = (ev) => el.querySelectorAll('[data-i]').forEach(c => c.checked = ev.target.checked);
  el.querySelector('#p-save').onclick = async () => {
    const by = document.getElementById('i-by').value.trim() || 'desconhecido';
    state.user = by;
    const chosen = [];
    el.querySelectorAll('[data-i]').forEach(c => {
      if (!c.checked) return;
      const i = Number(c.dataset.i);
      const e = { ...preview.entries[i] };
      e.kind = el.querySelector(`[data-kind="${i}"]`).value;
      e.basis = el.querySelector(`[data-basis="${i}"]`).value;
      e.unitPrice = e.basis === 'total' && e.qty ? e.price / e.qty : e.price;
      e.needsReview = (e.basis === 'unknown' && e.qty != null) || e.confidence === 'baixa';
      chosen.push(e);
    });
    if (!chosen.length && !preview.seenMessageIds?.length) return;
    const r = await api('/api/tft/entries', { method: 'POST', body: JSON.stringify({
      entries: chosen, by, source: preview.source || 'Discord TFT (colado manualmente)', seenMessageIds: preview.seenMessageIds || [],
    }) });
    el.querySelector('#p-save').disabled = true; // evita salvar o mesmo lote duas vezes
    el.querySelector('#p-status').textContent = `Salvo! ${chosen.length} anúncios (total: ${r.total}). ${r.git?.committed ? 'Commit criado no histórico.' : `Sem commit: ${r.git?.reason || ''}`}`;
  };
}

function renderRules(el) {
  el.innerHTML = `
    <div class="grid">
      <div class="card"><h3>Discord (TFT)</h3><p>Automatizar uma conta de usuário (“self-bot”, ler canais com seu token, extensões que raspam mensagens) é proibido pelo Discord e pode banir a conta. Por isso os anúncios chegam por <b>copiar e colar</b> ou por <b>encaminhamento</b> para o servidor de vocês, que um bot oficial lê.</p><p class="small muted">O bot nunca entra no TFT. Isso só seria possível com convite dos admins de lá.</p></div>
      <div class="card"><h3>Site de trade (GGG)</h3><p>A API do trade não faz parte da API pública documentada da GGG; consultá-la por script é engenharia reversa (Termos, seção 7i). O app só <b>gera links</b> de busca — você clica e confere.</p><p class="small muted">Para valores automáticos, o app usa o poe.ninja (que já agrega o trade). Caminho oficial futuro: a API de Currency Exchange da GGG via OAuth (inscrições de apps estão fechadas no momento).</p></div>
      <div class="card"><h3>poe.ninja</h3><p>Só os endpoints de <b>economia</b> são liberados. Builds/perfis/personagens são proibidos para terceiros. O app passa por um proxy local com cache de 30 min, um pedido por vez e User-Agent identificado.</p></div>
    </div>
    <h2>Formatos que o importador entende</h2>
    <ul class="clean small">
      <li>Quantidade: <code>20x Omen of Light</code>, <code>x20</code>, <code>20 Omen of Light</code></li>
      <li>Preço: <code>3 div</code>, <code>3d</code>, <code>150 ex</code>, <code>1.5k ex</code>, <code>@ 2 div</code></li>
      <li>Base: <code>each/ea/per/cada</code> = por unidade; <code>total/for all</code> = total. Sem indicação → marcado “revisar”.</li>
      <li>Liga/modo em linhas de cabeçalho valem para as linhas seguintes (<code>WTS Forbidden Rites SC</code>).</li>
      <li>Cabeçalhos do Discord (nome — data) e nomes de usuário são descartados.</li>
    </ul>
    <p class="small"><a href="${esc(searchUrl(state.league, { type: 'Divine Orb' }))}" target="_blank" rel="noopener">Exemplo de link de trade gerado ↗</a></p>`;
}
