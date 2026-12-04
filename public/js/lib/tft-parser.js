// Parser de anúncios colados MANUALMENTE do Discord (ex.: The Forbidden Trove).
// Não acessa o Discord: só lê o texto que você mesmo copiou e colou.
// Nomes de usuário não são guardados — só item, quantidade, preço e liga.

const CURRENCY_ALIASES = [
  [/^(divine|divines|divs?|d)$/i, 'divine'],
  [/^(exalted|exalts?|exa|ex|exs)$/i, 'exalted'],
  [/^(chaos|c)$/i, 'chaos'],
];
const PRICE_RE = /(?:@\s*)?(\d+(?:[.,]\d+)?)\s*(k)?\s*(divines?|divs?|d|exalted|exalts?|exa|exs|ex|chaos|c)\b(?:\s*(?:orbs?)?\s*(each|ea|per|apiece|cada|\/\s*ea|\/\s*each|total|tot|for all|all|in total))?/i;
const QTY_RE = /(?:^|\s)(\d{1,6})\s*x(?=\s|$)|(?:^|\s)x\s*(\d{1,6})(?=\s|$)|(?:^|\s)(\d{1,6})\s+(?=[a-z])/i;
const MODE_RE = /\b(wts|selling|sell|vendo|wtb|buying|buy|compro|lf|looking for)\b/i;
const LEAGUES = [
  [/\b(hc|hardcore)\s*(forbidden rites|fr)\b/i, 'HC Forbidden Rites'],
  [/\b(forbidden rites|fr|0\.5\.5)\b/i, 'Forbidden Rites'],
  [/\b(hc|hardcore)\s*(runes of aldur|roa)\b/i, 'HC Runes of Aldur'],
  [/\b(runes of aldur|roa)\b/i, 'Runes of Aldur'],
  [/\bstandard\b/i, 'Standard'],
];
const SERVICE_RE = /\b(service|services|carry|carries|rush|boss(?:es)?|kills?|runs?|leveling|levelling|levels?|lvl|acts?|campaign|uber|simulacrum|trials?|sanctum|atlas|completion|ascend|ascendancy|pinnacle|unlock|craft(?:ing)? service|boost)\b/i;

function normCurrency(raw) {
  for (const [re, id] of CURRENCY_ALIASES) if (re.test(raw)) return id;
  return raw.toLowerCase();
}

function detectLeague(line) {
  for (const [re, name] of LEAGUES) if (re.test(line)) return name;
  return null;
}

function detectMode(line) {
  const m = line.match(MODE_RE);
  if (!m) return null;
  return /wtb|buy|compro|lf|looking/i.test(m[1]) ? 'WTB' : 'WTS';
}

// Discord ao copiar inclui cabeçalhos tipo "Fulano — 10/09/2026 14:32" ou "[14:32] Fulano:".
function isDiscordHeader(line) {
  return /—\s*(\d{1,2}\/\d{1,2}\/\d{2,4}|today|hoje|yesterday|ontem)/i.test(line);
}
// "[14:32] Fulano: WTS ..." -> "WTS ..." (remove o nome de quem postou)
function stripInlineAuthor(line) {
  return line.replace(/^\[\d{1,2}:\d{2}(?::\d{2})?\]\s*[^:]{1,40}:\s*/, '');
}

function singular(s) {
  return s.replace(/\bomens\b/gi, 'Omen').replace(/\bcores\b/gi, 'Core').replace(/\bessences\b/gi, 'Essence')
    .replace(/\bruns\b/gi, 'Run').replace(/\borbs\b/gi, 'Orb').replace(/\bcatalysts\b/gi, 'Catalyst');
}

// Atributos de bases: "White Heavy Belt", "ilvl 82", "uncorrupted"
const RARITY_RE = [
  [/\b(white|normal)\b/i, 'normal'],
  [/\b(blue|magic)\b/i, 'magic'],
  [/\b(yellow|rare)\b/i, 'rare'],
];
const ILVL_RE = /\b(?:ilvl|ilevel|item\s*level|il)\s*:?\s*(\d{1,3})\b|\bi(\d{2})\b/i;
const UNCORRUPTED_RE = /\b(uncorrupted|non[-\s]?corrupted|not\s+corrupted|uncorr)\b/i;
const CORRUPTED_RE = /\b(corrupted|corr)\b/i;

function itemAttrs(text) {
  let rarity = null;
  for (const [re, r] of RARITY_RE) if (re.test(text)) { rarity = r; break; }
  const il = text.match(ILVL_RE);
  const ilvl = il ? Number(il[1] || il[2]) : null;
  const corrupted = UNCORRUPTED_RE.test(text) ? false : CORRUPTED_RE.test(text) ? true : (rarity === 'normal' ? false : null);
  return { rarity, ilvl, corrupted };
}

function stripAttrs(s) {
  for (const [re] of RARITY_RE) s = s.replace(re, ' ');
  return s.replace(ILVL_RE, ' ').replace(UNCORRUPTED_RE, ' ').replace(CORRUPTED_RE, ' ').replace(/\s+/g, ' ').trim();
}

const titleCase = (s) => s.replace(/\b([a-z])([a-z']*)/gi, (_, a, b) => a.toUpperCase() + b.toLowerCase());

const RANGE_DASH = '‑'; // hífen que não é removido na limpeza: "50-65" continua "50-65"

function cleanName(line, priceMatch) {
  let s = (priceMatch ? line.replace(priceMatch[0], ' ') : line)
    .replace(/(\d)\s*[-–—]\s*(\d)/g, `$1${RANGE_DASH}$2`)
    .replace(MODE_RE, ' ')
    .replace(/<[^>]+>/g, ' ')            // menções/emojis do Discord
    .replace(/@\S+/g, ' ')                // @menções em texto
    .replace(/:[a-z0-9_]+:/gi, ' ')       // :emoji:
    .replace(/(?:^|\s)(\d{1,6})\s*x(?=\s|$)|(?:^|\s)x\s*(\d{1,6})(?=\s|$)/i, ' ')
    .replace(/^\s*\d{1,6}\s+/, ' ')
    .replace(/\b(each|ea|per|for|at|price|preço|pm|dm|me|ign|@)\b/gi, ' ')
    .replace(/[|•*_~`>\-–—:,;!=()[\]]+/g, ' ')
    .replace(/\s+/g, ' ').trim();
  for (const [re] of LEAGUES) s = s.replace(re, ' ').trim();
  return s.replace(/\s+/g, ' ').replaceAll(RANGE_DASH, '-').trim();
}

// "300 divines per act" -> unidade "act" (preço é por ato)
function perUnit(line, priceMatch) {
  const after = line.slice(priceMatch.index + priceMatch[0].length - (priceMatch[4] ? priceMatch[4].length : 0));
  const m = after.match(/^\s*per\s+([a-z]+)/i);
  return m && !/^(each|ea|unit|item|piece)$/i.test(m[1]) ? m[1].toLowerCase() : null;
}

export function matchKnown(text, knownNames) {
  if (!knownNames?.length) return null;
  const hay = ' ' + singular(text).toLowerCase() + ' ';
  let best = null;
  for (const name of knownNames) {
    const n = name.toLowerCase();
    if (n.length < 4) continue;
    if (hay.includes(' ' + n + ' ') || hay.includes(n)) {
      if (!best || n.length > best.length) best = name;
    }
  }
  return best;
}

/**
 * @param {string} text texto colado
 * @param {{knownNames?: string[], defaultLeague?: string, postedAt?: string}} opts
 * @returns {{entries: object[], skipped: string[]}}
 */
export function parseTftText(text, opts = {}) {
  const entries = [];
  const skipped = [];
  let ctxLeague = opts.defaultLeague || null;
  let ctxMode = 'WTS';
  let ctxService = null; // título de serviço ("ACT CARRY/LEVELING") que vale para as linhas seguintes

  for (const rawLine of String(text).split(/\r?\n/)) {
    const line = stripInlineAuthor(rawLine.trim());
    if (!line) continue;
    if (isDiscordHeader(line)) { ctxMode = 'WTS'; ctxService = null; continue; }
    if (/https?:\/\//i.test(line)) { skipped.push(line); continue; }

    const league = detectLeague(line);
    const mode = detectMode(line);
    if (league) ctxLeague = league;
    if (mode) ctxMode = mode;

    // Usa o ÚLTIMO preço da linha: em "300 Exalted Orb 1 div total" o preço é "1 div", não "300 Exalted".
    const all = [...line.matchAll(new RegExp(PRICE_RE.source, 'gi'))];
    const pm = all.length ? all[all.length - 1] : null;
    if (!pm) {
      if (SERVICE_RE.test(line)) {
        const title = cleanName(line, null);
        if (title && !matchKnown(title, opts.knownNames)) ctxService = title;
        else if (!league && !mode) skipped.push(line);
      } else if (!league && !mode) skipped.push(line);
      continue;
    }

    const amount = Number(pm[1].replace(',', '.')) * (pm[2] ? 1000 : 1);
    const currency = normCurrency(pm[3]);
    const basisRaw = (pm[4] || '').toLowerCase();
    const unit = perUnit(line, pm);
    let name = cleanName(line, pm);
    if (unit) name = name.replace(new RegExp(`\\s*\\b${unit}\\s*$`, 'i'), '').trim();
    if (!name || name.length < 3) { skipped.push(line); continue; }
    const known = matchKnown(name, opts.knownNames);
    const isService = !known && (Boolean(ctxService) || SERVICE_RE.test(name));
    if (isService) {
      if (ctxService && !name.toLowerCase().includes(ctxService.toLowerCase())) name = `${ctxService} — ${name}`;
      if (unit) name += ` (por ${unit})`;
    }
    // Bases (ex.: "White Heavy Belt"): raridade/ilvl/corrupção viram filtros do link de trade.
    const attrs = !isService && !known ? itemAttrs(name) : { rarity: null, ilvl: null, corrupted: null };
    if (attrs.rarity || attrs.ilvl != null) name = titleCase(stripAttrs(name));

    // Em serviços, números são níveis/atos, não quantidade.
    const qm = isService ? null : line.replace(pm[0], ' ').match(QTY_RE);
    const qty = qm ? Number(qm[1] || qm[2] || qm[3]) : null;
    // Sem quantidade, o preço é do item/serviço inteiro (= por unidade).
    const basis = /each|ea|per|apiece|cada/.test(basisRaw) || qty == null ? 'each' : /total|tot|all/.test(basisRaw) ? 'total' : 'unknown';

    let unitPrice = null;
    if (basis === 'each' || (!qty && basis !== 'total')) unitPrice = amount;
    else if (qty && basis === 'total') unitPrice = amount / qty;
    else if (qty && basis === 'unknown') unitPrice = amount; // suposição: por unidade (marcado para revisão)

    entries.push({
      mode: ctxMode,
      league: ctxLeague,
      kind: isService ? 'service' : 'bulk',
      item: known || (isService ? name : singular(name)),
      matched: Boolean(known),
      rarity: attrs.rarity,
      ilvl: attrs.ilvl,
      corrupted: attrs.corrupted,
      qty,
      price: amount,
      currency,
      basis,
      unitPrice,
      needsReview: basis === 'unknown' && qty != null,
      postedAt: opts.postedAt || null,
      raw: line.slice(0, 300),
    });
  }
  return { entries, skipped };
}
