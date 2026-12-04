// Gera LINKS para o site oficial de trade (pathofexile.com/trade2).
// Nenhuma requisição automática é feita ao site de trade: o app só monta a URL
// e VOCÊ clica e confere manualmente. Isso respeita o ToS da GGG (a API de trade
// não faz parte da API pública documentada).

const BASE = 'https://www.pathofexile.com/trade2';

function enc(obj) {
  return encodeURIComponent(JSON.stringify(obj));
}

/** Busca por item (únicos, bases, itens em geral). */
export function searchUrl(league, { name, type, onlineOnly = true } = {}) {
  const query = { status: { option: onlineOnly ? 'online' : 'any' }, stats: [{ type: 'and', filters: [] }] };
  if (name) query.name = name;
  if (type) query.type = type;
  return `${BASE}/search/poe2/${encodeURIComponent(league)}?q=${enc({ query, sort: { price: 'asc' } })}`;
}

/** Currency exchange em bulk (usa os IDs de trade — o poe.ninja usa os mesmos IDs). */
export function exchangeUrl(league, wantId, haveId = 'divine') {
  const q = { exchange: { status: { option: 'online' }, want: [wantId], have: [haveId] } };
  return `${BASE}/exchange/poe2/${encodeURIComponent(league)}?q=${enc(q)}`;
}

/** Melhor link para uma linha do poe.ninja. */
export function linkForNinjaLine(league, line) {
  if (line.kind === 'exchange') return exchangeUrl(league, line.id, line.id === 'divine' ? 'exalted' : 'divine');
  return searchUrl(league, { name: line.name, type: line.baseType });
}

/** Link para um anúncio importado do TFT (bulk). Se casou com um item do poe.ninja com id de trade, usa o exchange. */
export function linkForBulkEntry(league, entry, ninjaIndex) {
  const hit = ninjaIndex?.get(entry.item.toLowerCase());
  if (hit) return linkForNinjaLine(league, hit);
  return searchUrl(league, { type: entry.item });
}
