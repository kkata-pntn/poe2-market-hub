// Gera LINKS para o site oficial de trade (pathofexile.com/trade2).
// Nenhuma requisição automática é feita ao site de trade: o app só monta a URL
// e VOCÊ clica e confere manualmente. Isso respeita o ToS da GGG (a API de trade
// não faz parte da API pública documentada).

const BASE = 'https://www.pathofexile.com/trade2';

function enc(obj) {
  return encodeURIComponent(JSON.stringify(obj));
}

/** Busca por item (únicos, bases, itens em geral). */
export function searchUrl(league, { name, type, rarity, corrupted, ilvl, onlineOnly = true } = {}) {
  const query = { status: { option: onlineOnly ? 'online' : 'any' }, stats: [{ type: 'and', filters: [] }] };
  if (name) query.name = name;
  if (type) query.type = type;
  const filters = {};
  if (rarity) filters.type_filters = { filters: { rarity: { option: rarity } } };
  const misc = {};
  if (corrupted === true || corrupted === false) misc.corrupted = { option: String(corrupted) };
  if (ilvl) misc.ilvl = { min: ilvl };
  if (Object.keys(misc).length) filters.misc_filters = { filters: misc };
  if (Object.keys(filters).length) query.filters = filters;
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
  // Bases: ex. "White Heavy Belt" -> Heavy Belt, raridade normal, não corrompido
  return searchUrl(league, { type: entry.item, rarity: entry.rarity, corrupted: entry.corrupted, ilvl: entry.ilvl });
}

/** Descrição curta dos filtros do link (para mostrar ao lado). */
export function filtersLabel(entry) {
  const r = { normal: 'normal', magic: 'mágico', rare: 'raro' }[entry.rarity];
  return [r, entry.corrupted === false ? 'não corrompido' : entry.corrupted === true ? 'corrompido' : null, entry.ilvl ? `ilvl ${entry.ilvl}+` : null]
    .filter(Boolean).join(' · ');
}
