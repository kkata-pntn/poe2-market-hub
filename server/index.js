// Servidor local do PoE2 Market Hub. Sem dependências externas: `npm start` (ou `node server/index.js`).
import http from 'node:http';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { ROOT, config, USER_AGENT } from './config.js';
import { getLeagues, getOverview, normalize, getIcon, EXCHANGE_TYPES, ITEM_TYPES } from './ninja.js';
import { history, commitData } from './git.js';
import * as discord from './discord.js';
import * as claude from './claude.js';

const PUBLIC = path.join(ROOT, 'public');
const DATA = path.join(ROOT, 'data');
const TFT_FILE = path.join(DATA, 'tft', 'entries.json');
const SEEN_FILE = path.join(DATA, 'tft', 'discord-seen.json');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
};

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

async function readJson(file, fallback) {
  try { return JSON.parse(await readFile(file, 'utf8')); } catch { return fallback; }
}

async function writeJson(file, data) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(data, null, 2) + '\n');
}

async function body(req) {
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 2_000_000) throw new Error('payload grande demais'); }
  return raw ? JSON.parse(raw) : {};
}

async function ninjaIndex(league) {
  // Índice de nomes de TODAS as categorias de exchange (cacheado), usado para reconhecer itens nos anúncios.
  const out = [];
  for (const type of Object.keys(EXCHANGE_TYPES)) {
    try {
      const n = normalize(type, await getOverview(league, type));
      for (const l of n.lines) out.push({ id: l.id, name: l.name, value: l.value, category: type, kind: l.kind, baseType: l.baseType, icon: l.icon });
    } catch (e) { console.warn('índice', type, e.message); }
  }
  return out;
}

const routes = {
  'GET /api/meta': async () => {
    const leagues = (await getLeagues()).data;
    return {
      leagues, currentLeague: leagues[0]?.id, userAgent: USER_AGENT, contactSet: Boolean(config.contact),
      exchangeTypes: EXCHANGE_TYPES, itemTypes: ITEM_TYPES, cacheMinutes: config.ninjaCacheMinutes,
    };
  },
  'GET /api/ninja/overview': async (req, url) => {
    const league = url.searchParams.get('league');
    const type = url.searchParams.get('type');
    if (!league || !type) throw Object.assign(new Error('league e type são obrigatórios'), { status: 400 });
    const payload = await getOverview(league, type);
    return { ...normalize(type, payload), fetchedAt: payload.fetchedAt, cache: payload.cache, warning: payload.warning };
  },
  'GET /api/ninja/index': async (req, url) => ({ items: await ninjaIndex(url.searchParams.get('league')) }),

  'GET /api/tft/entries': async () => readJson(TFT_FILE, { entries: [] }),
  'POST /api/tft/entries': async (req) => {
    const { entries = [], source = 'colado manualmente', by = 'desconhecido', seenMessageIds = [] } = await body(req);
    const db = await readJson(TFT_FILE, { entries: [] });
    const importedAt = new Date().toISOString();
    for (const e of entries) db.entries.push({ ...e, id: randomUUID(), importedAt, source, by });
    await writeJson(TFT_FILE, db);
    const files = ['data/tft/entries.json'];
    if (seenMessageIds.length) {
      // Mensagens do canal do bot já revisadas (importadas ou descartadas) não aparecem de novo — em nenhum dos PCs.
      const seen = await readJson(SEEN_FILE, { ids: [] });
      seen.ids = [...new Set([...seen.ids, ...seenMessageIds.map(String)])];
      await writeJson(SEEN_FILE, seen);
      files.push('data/tft/discord-seen.json');
    }
    const git = await commitData(files, `dados(tft): +${entries.length} anúncios importados por ${by}`);
    return { ok: true, total: db.entries.length, git };
  },

  'GET /api/discord/status': async () => {
    try { return await discord.status(); } catch (e) { return { configured: true, error: e.message }; }
  },
  'GET /api/discord/messages': async () => {
    const seen = await readJson(SEEN_FILE, { ids: [] });
    const messages = await discord.recentMessages(new Set(seen.ids));
    return { messages };
  },
  // Leitura com o Claude (opcional, API paga). Só texto dos anúncios; a chave fica no servidor.
  'GET /api/claude/status': async () => claude.status(),
  'POST /api/claude/parse': async (req) => {
    const { messages = [], knownNames = [], defaultLeague = null } = await body(req);
    if (!Array.isArray(messages) || !messages.length) throw Object.assign(new Error('nenhuma mensagem'), { status: 400 });
    if (messages.length > 300) throw Object.assign(new Error('no máximo 300 mensagens por vez'), { status: 400 });
    return claude.parseMessages(messages, { knownNames, defaultLeague });
  },
  'DELETE /api/tft/entries': async (req, url) => {
    const id = url.searchParams.get('id');
    const db = await readJson(TFT_FILE, { entries: [] });
    const before = db.entries.length;
    db.entries = db.entries.filter(e => e.id !== id);
    await writeJson(TFT_FILE, db);
    const git = await commitData(['data/tft/entries.json'], `dados(tft): removido 1 anúncio`);
    return { ok: true, removed: before - db.entries.length, git };
  },

  'GET /api/history': async () => history(),
};

async function serveStatic(res, urlPath) {
  let p = decodeURIComponent(urlPath);
  if (p === '/' || !path.extname(p)) p = '/index.html';
  const file = path.normalize(path.join(PUBLIC, p));
  if (!file.startsWith(PUBLIC)) return send(res, 403, 'proibido', 'text/plain');
  try {
    await stat(file);
    send(res, 200, await readFile(file), MIME[path.extname(file)] || 'application/octet-stream');
  } catch { send(res, 404, 'não encontrado', 'text/plain'); }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    // Arquivos de dados de seções (data/*.json) — somente leitura pela interface.
    const dataMatch = url.pathname.match(/^\/api\/data\/([a-z0-9-]+)$/);
    if (req.method === 'GET' && dataMatch) {
      const d = await readJson(path.join(DATA, `${dataMatch[1]}.json`), null);
      return d ? send(res, 200, d) : send(res, 404, { error: 'arquivo de dados não encontrado' });
    }
    if (req.method === 'GET' && url.pathname === '/api/icon') {
      const buf = await getIcon(url.searchParams.get('u') || '');
      res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=604800' });
      return res.end(buf);
    }
    const handler = routes[`${req.method} ${url.pathname}`];
    if (handler) return send(res, 200, await handler(req, url));
    if (url.pathname.startsWith('/api/')) return send(res, 404, { error: 'rota não encontrada' });
    return serveStatic(res, url.pathname);
  } catch (err) {
    console.error(err);
    send(res, err.status || 500, { error: err.message });
  }
});

// Só escuta em localhost: ninguém da rede acessa seu PC por aqui.
server.listen(config.port, '127.0.0.1', () => {
  console.log(`PoE2 Market Hub rodando em http://localhost:${config.port}`);
  if (!config.contact) console.log('Dica: defina "contact" em config.local.json (o poe.ninja pede um contato no User-Agent).');
});
