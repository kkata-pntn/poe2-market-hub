// Proxy com cache para a API PÚBLICA de economia do poe.ninja (PoE2).
// Regras do poe.ninja (https://poe.ninja/docs/api):
//  - só endpoints de ECONOMIA (builds/profiles/characters são proibidos para terceiros);
//  - passar pelo próprio backend, com cache, User-Agent identificável e baixo volume;
//  - respeitar cache/ETag; dados do PoE2 atualizam ~1x por hora.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ROOT, config, USER_AGENT } from './config.js';

const BASE = 'https://poe.ninja/poe2/api/economy';
const CACHE_DIR = path.join(ROOT, 'cache', 'ninja');

export const EXCHANGE_TYPES = {
  Currency: 'Currency', Fragments: 'Fragmentos', Abyss: 'Ossos Abissais', UncutGems: 'Gemas Uncut',
  LineageSupportGems: 'Gemas Lineage', Essences: 'Essências', SoulCores: 'Soul Cores', Idols: 'Ídolos',
  Runes: 'Runas', Ritual: 'Omens', Expedition: 'Expedition', Delirium: 'Liquid Emotions',
  Breach: 'Catalisadores', Verisium: 'Verisium',
};
export const ITEM_TYPES = {
  UniqueWeapons: 'Armas Únicas', UniqueArmours: 'Armaduras Únicas', UniqueAccessories: 'Acessórios Únicos',
  UniqueFlasks: 'Frascos Únicos', UniqueCharms: 'Charms Únicos', UniqueJewels: 'Joias Únicas',
  UniqueSanctumRelics: 'Relíquias Únicas', UniqueTablets: 'Tablets Únicos', PrecursorTablets: 'Precursor Tablets',
};

const inflight = new Map();
let lastRequestAt = 0;
const MIN_GAP_MS = 1500; // espaçamento mínimo entre chamadas ao poe.ninja

function cacheFile(key) {
  return path.join(CACHE_DIR, key.replace(/[^a-z0-9_-]+/gi, '_') + '.json');
}

async function readCache(key) {
  try { return JSON.parse(await readFile(cacheFile(key), 'utf8')); } catch { return null; }
}

async function fetchWithCache(key, url) {
  const ttl = config.ninjaCacheMinutes * 60_000;
  const cached = await readCache(key);
  if (cached && Date.now() - cached.fetchedAt < ttl) return { ...cached, cache: 'hit' };
  if (inflight.has(key)) return inflight.get(key);

  const job = (async () => {
    const wait = lastRequestAt + MIN_GAP_MS - Date.now();
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
    lastRequestAt = Date.now();
    const headers = { 'User-Agent': USER_AGENT, Accept: 'application/json' };
    if (cached?.etag) headers['If-None-Match'] = cached.etag;
    try {
      const res = await fetch(url, { headers });
      if (res.status === 304 && cached) {
        const updated = { ...cached, fetchedAt: Date.now() };
        await writeFile(cacheFile(key), JSON.stringify(updated));
        return { ...updated, cache: 'revalidated' };
      }
      if (!res.ok) throw new Error(`poe.ninja respondeu ${res.status}`);
      const data = await res.json();
      const entry = { fetchedAt: Date.now(), etag: res.headers.get('etag'), url, data };
      await mkdir(CACHE_DIR, { recursive: true });
      await writeFile(cacheFile(key), JSON.stringify(entry));
      return { ...entry, cache: 'miss' };
    } catch (err) {
      if (cached) return { ...cached, cache: 'stale', warning: err.message };
      throw err;
    } finally {
      inflight.delete(key);
    }
  })();
  inflight.set(key, job);
  return job;
}

export function getLeagues() {
  return fetchWithCache('leagues', `${BASE}/leagues`);
}

export function getOverview(league, type) {
  const q = `league=${encodeURIComponent(league)}&type=${encodeURIComponent(type)}`;
  if (EXCHANGE_TYPES[type]) return fetchWithCache(`ex_${league}_${type}`, `${BASE}/exchange/current/overview?${q}`);
  if (ITEM_TYPES[type]) return fetchWithCache(`it_${league}_${type}`, `${BASE}/stash/current/item/overview?${q}`);
  throw Object.assign(new Error(`Categoria desconhecida: ${type}`), { status: 400 });
}

// Ícones: baixados uma única vez do poe.ninja / CDN da GGG e servidos do cache local
// (evita repetir pedidos ao poe.ninja a cada tela aberta).
const ICON_DIR = path.join(ROOT, 'cache', 'icons');
const ICON_HOSTS = new Set(['poe.ninja', 'web.poecdn.com']);

export async function getIcon(url) {
  let u;
  try { u = new URL(url); } catch { throw Object.assign(new Error('URL inválida'), { status: 400 }); }
  if (u.protocol !== 'https:' || !ICON_HOSTS.has(u.hostname)) throw Object.assign(new Error('host não permitido'), { status: 400 });
  const { createHash } = await import('node:crypto');
  const file = path.join(ICON_DIR, createHash('sha1').update(u.href).digest('hex') + '.png');
  try { return await readFile(file); } catch {}
  const res = await fetch(u.href, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw Object.assign(new Error(`ícone ${res.status}`), { status: 502 });
  const buf = Buffer.from(await res.arrayBuffer());
  await mkdir(ICON_DIR, { recursive: true });
  await writeFile(file, buf);
  return buf;
}

// Normaliza as duas formas de resposta numa lista simples para a interface.
export function normalize(type, payload) {
  const d = payload.data;
  const core = d.core || {};
  const rates = core.rates || {};
  if (EXCHANGE_TYPES[type]) {
    const meta = new Map([...(core.items || []), ...(d.items || [])].map(i => [i.id, i]));
    return {
      primary: core.primary, rates,
      lines: d.lines.map(l => {
        const m = meta.get(l.id) || {};
        return {
          kind: 'exchange', id: l.id, name: m.name || l.id, baseType: m.name || l.id,
          // o poe.ninja devolve o caminho da imagem no CDN oficial da GGG (web.poecdn.com)
          icon: m.image ? (m.image.startsWith('http') ? m.image : `https://web.poecdn.com${m.image}`) : null, detailsId: m.detailsId,
          value: l.primaryValue, volume: l.volumePrimaryValue,
          change: l.sparkline?.totalChange ?? null, spark: l.sparkline?.data || [],
        };
      }),
    };
  }
  return {
    primary: core.primary, rates,
    lines: d.lines.map(l => ({
      kind: 'item', id: l.id, name: l.name, baseType: l.baseType, category: l.category,
      icon: l.icon, detailsId: l.detailsId, value: Number(l.primaryValue),
      listings: Number(l.listingCount) || 0, corrupted: String(l.corrupted) === 'True',
      change: l.sparkLine?.totalChange ?? null, spark: l.sparkLine?.data || [],
      mods: (l.explicitModifiers || []).map(m => m.text),
    })),
  };
}
