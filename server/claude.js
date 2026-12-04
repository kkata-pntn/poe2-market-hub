// Leitura de anúncios com o Claude (API da Anthropic) — OPCIONAL e pago à parte da assinatura do Claude.
// - Só roda no servidor; a chave nunca vai para o navegador, logs ou Git.
// - Credencial: "anthropicApiKey" em config.local.json OU o login do `ant auth login` / variável ANTHROPIC_API_KEY.
// - Recebe só o TEXTO dos anúncios (sem nome de quem postou) e devolve dados estruturados para revisão humana.
import Anthropic from '@anthropic-ai/sdk';
import { config } from './config.js';
import { matchKnown } from '../public/js/lib/tft-parser.js';

const MODEL = config.claudeModel || 'claude-opus-5-5';
const CHUNK = 20; // mensagens por chamada

let client = null;
function getClient() {
  if (!client) client = config.anthropicApiKey ? new Anthropic({ apiKey: config.anthropicApiKey }) : new Anthropic();
  return client;
}

const SYSTEM = `Você lê anúncios de troca do Path of Exile 2 copiados de um canal do Discord (estilo The Forbidden Trove).
Para cada anúncio de compra/venda, extraia uma entrada. Uma mensagem pode ter várias entradas (uma por item ou serviço).
Regras:
- "item": nome do item como aparece no jogo, em inglês e no singular (ex.: "Divine Orb", "Omen of Light", "Heavy Belt"). Para bases, NÃO inclua raridade/ilvl no nome ("White Heavy Belt" -> item "Heavy Belt", rarity "normal").
- Serviços (carry, leveling, boss kill, trials etc.): kind "service" e "item" descreve o serviço de forma curta, incluindo faixa de nível/ato e a unidade do preço se houver (ex.: "Act carry — níveis 50-65 (por ato)").
- "price" e "currency": o preço pedido. Moedas: d/div/divine -> "divine"; ex/exa/exalt -> "exalted"; c/chaos -> "chaos"; outra -> "other". "k" = mil.
- "basis": "each" se o preço é por unidade, "total" se é pelo lote todo, "unknown" se não dá para saber. Sem quantidade, use "each".
- "qty": quantidade anunciada ou null. Em serviços, null.
- "corrupted": false se disser uncorrupted ou se for item branco/normal sem menção a corrupção; true se corrompido; senão null.
- "league": liga se mencionada (ex.: "Forbidden Rites", "Runes of Aldur", "HC Forbidden Rites", "Standard"), senão null.
- "confidence": "alta", "media" ou "baixa". Use "baixa" quando estiver chutando.
- "note": observação curta em português só se ajudar (ex.: "preço por ato", "preço no privado"), senão "".
- Ignore mensagens sem anúncio (conversa, links, "preço no PM" sem item). Nunca invente preços.
- Nunca inclua nomes de usuário.`;

const nullable = (type, extra = {}) => ({ anyOf: [{ type, ...extra }, { type: 'null' }] });

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['entries'],
  properties: {
    entries: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['messageId', 'mode', 'kind', 'item', 'qty', 'price', 'currency', 'basis', 'rarity', 'ilvl', 'corrupted', 'league', 'confidence', 'note'],
        properties: {
          messageId: { type: 'string' },
          mode: { type: 'string', enum: ['WTS', 'WTB'] },
          kind: { type: 'string', enum: ['bulk', 'service'] },
          item: { type: 'string' },
          qty: nullable('integer'),
          price: { type: 'number' },
          currency: { type: 'string', enum: ['divine', 'exalted', 'chaos', 'other'] },
          basis: { type: 'string', enum: ['each', 'total', 'unknown'] },
          rarity: nullable('string', { enum: ['normal', 'magic', 'rare'] }),
          ilvl: nullable('integer'),
          corrupted: nullable('boolean'),
          league: nullable('string'),
          confidence: { type: 'string', enum: ['alta', 'media', 'baixa'] },
          note: { type: 'string' },
        },
      },
    },
  },
};

/** Verifica se há credencial válida (chamada gratuita: consulta o modelo, não gera texto). */
export async function status() {
  try {
    await getClient().models.retrieve(MODEL);
    return { configured: true, model: MODEL };
  } catch (e) {
    client = null; // tenta de novo na próxima (ex.: depois de um `ant auth login`)
    const msg = e instanceof Anthropic.AuthenticationError ? 'credencial inválida'
      : e instanceof Anthropic.APIError ? `API respondeu ${e.status}`
      : 'sem credencial (rode `ant auth login` ou coloque anthropicApiKey em config.local.json)';
    return { configured: false, model: MODEL, error: msg };
  }
}

/** Converte a resposta do Claude para o mesmo formato do parser local (tft-parser.js). */
export function toEntries(raw, byId, { knownNames = [], defaultLeague = null } = {}) {
  const out = [];
  for (const r of raw) {
    const msg = byId.get(r.messageId);
    if (!msg || !r.item || !(r.price > 0)) continue;
    const known = r.kind === 'bulk' ? matchKnown(r.item, knownNames) : null;
    const qty = r.qty ?? null;
    const basis = qty == null ? 'each' : r.basis;
    const unitPrice = basis === 'total' && qty ? r.price / qty : r.price;
    out.push({
      mode: r.mode, league: r.league || defaultLeague, kind: r.kind,
      item: known || r.item, matched: Boolean(known),
      rarity: r.rarity ?? null, ilvl: r.ilvl ?? null, corrupted: r.corrupted ?? null,
      qty, price: r.price, currency: r.currency, basis, unitPrice,
      needsReview: r.confidence === 'baixa' || (basis === 'unknown' && qty != null),
      confidence: r.confidence, note: r.note || '', parsedBy: 'claude',
      postedAt: msg.postedAt || null, sourceMessageId: msg.id,
      raw: String(msg.text).slice(0, 300),
    });
  }
  return out;
}

async function parseChunk(messages) {
  const user = messages.map(m => `<mensagem id="${m.id}">\n${m.text}\n</mensagem>`).join('\n\n');
  const res = await getClient().beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default', // se o modelo recusar, a API refaz com um modelo substituto
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
    system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: user }],
  });
  if (res.stop_reason === 'refusal') throw new Error('o Claude recusou ler estas mensagens');
  if (res.stop_reason === 'max_tokens') throw new Error('resposta cortada (mensagens demais de uma vez)');
  const text = res.content.filter(b => b.type === 'text').map(b => b.text).join('');
  return { entries: JSON.parse(text).entries, usage: res.usage };
}

/**
 * @param {{id:string, text:string, postedAt?:string}[]} messages
 * @param {{knownNames?:string[], defaultLeague?:string}} opts
 */
export async function parseMessages(messages, opts = {}) {
  const list = messages.filter(m => m && m.id && String(m.text || '').trim()).map(m => ({ ...m, id: String(m.id) }));
  const byId = new Map(list.map(m => [m.id, m]));
  const entries = [];
  const usage = { input: 0, output: 0, cacheRead: 0 };
  for (let i = 0; i < list.length; i += CHUNK) {
    const r = await parseChunk(list.slice(i, i + CHUNK));
    entries.push(...toEntries(r.entries, byId, opts));
    usage.input += r.usage.input_tokens || 0;
    usage.output += r.usage.output_tokens || 0;
    usage.cacheRead += r.usage.cache_read_input_tokens || 0;
  }
  return { entries, usage, model: MODEL };
}
