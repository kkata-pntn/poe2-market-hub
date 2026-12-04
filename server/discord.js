// Leitura do canal do SEU servidor do Discord por um BOT OFICIAL (API oficial, token de bot).
// Fluxo permitido: vocês encaminham manualmente anúncios do TFT para esse canal; o bot só lê o
// seu servidor. Nunca use token de usuário aqui (isso seria self-bot e dá ban).
import { config } from './config.js';

const API = 'https://discord.com/api/v10';
const UA = 'DiscordBot (https://github.com/kkata-pntn/poe2-market-hub, 0.1)';

export function isConfigured() {
  return Boolean(config.discordBotToken && config.discordChannelId);
}

async function call(path) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(API + path, { headers: { Authorization: `Bot ${config.discordBotToken}`, 'User-Agent': UA } });
    if (res.status === 429) {
      const body = await res.json().catch(() => ({}));
      await new Promise(r => setTimeout(r, Math.ceil((body.retry_after ?? 1) * 1000)));
      continue;
    }
    if (res.status === 401) throw new Error('Token do bot inválido (confira discordBotToken em config.local.json).');
    if (res.status === 403) throw new Error('O bot não tem acesso ao canal (precisa de "Ver canal" e "Ler histórico de mensagens").');
    if (res.status === 404) throw new Error('Canal não encontrado (confira discordChannelId em config.local.json).');
    if (!res.ok) throw new Error(`Discord respondeu ${res.status}`);
    return res.json();
  }
  throw new Error('Discord limitou as requisições; tente de novo em alguns segundos.');
}

/** Texto útil de uma mensagem: conteúdo próprio + mensagens encaminhadas + embeds. */
export function messageText(m) {
  const parts = [];
  if (m.content) parts.push(m.content);
  for (const snap of m.message_snapshots || []) {
    const s = snap.message || {};
    if (s.content) parts.push(s.content);
    for (const e of s.embeds || []) parts.push([e.title, e.description].filter(Boolean).join('\n'));
  }
  for (const e of m.embeds || []) parts.push([e.title, e.description].filter(Boolean).join('\n'));
  return parts.filter(Boolean).join('\n').trim();
}

export async function status() {
  if (!isConfigured()) return { configured: false };
  const [me, channel] = await Promise.all([call('/users/@me'), call(`/channels/${config.discordChannelId}`)]);
  return { configured: true, bot: me.username, channel: channel.name };
}

/**
 * Mensagens recentes do canal (até `max`), mais antigas primeiro, sem as já importadas.
 * Data do post = data da mensagem original encaminhada, quando existir.
 */
export async function recentMessages(skipIds = new Set(), max = 300) {
  if (!isConfigured()) throw Object.assign(new Error('Bot do Discord não configurado.'), { status: 400 });
  const out = [];
  let before = null;
  while (out.length < max) {
    const page = await call(`/channels/${config.discordChannelId}/messages?limit=100${before ? `&before=${before}` : ''}`);
    if (!page.length) break;
    out.push(...page);
    before = page[page.length - 1].id;
    if (page.length < 100) break;
  }
  return out
    .filter(m => !m.author?.bot && !skipIds.has(m.id))
    .map(m => ({
      id: m.id,
      postedAt: (m.message_snapshots?.[0]?.message?.timestamp || m.timestamp || '').slice(0, 10),
      forwarded: Boolean(m.message_snapshots?.length),
      text: messageText(m),
    }))
    .filter(m => m.text)
    .reverse();
}
