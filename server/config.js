// Configuração do servidor. Valores pessoais (contato) ficam em config.local.json, que NÃO vai pro Git.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const defaults = {
  port: 5173,
  // poe.ninja pede um User-Agent que identifique o app e um contato.
  // Defina "contact" em config.local.json (ex.: um e-mail ou Discord seu).
  contact: '',
  // Tempo de cache das respostas do poe.ninja. PoE2 atualiza ~1x por hora; não diminua abaixo de 10 min.
  ninjaCacheMinutes: 30,
  // Bot OFICIAL do Discord, só no servidor de vocês (veja docs/discord-bot.md). Token é segredo: só aqui.
  discordBotToken: '',
  discordChannelId: '',
  // Claude (opcional, pago à parte): chave da API da Anthropic. Vazio = usa o login do `ant auth login`.
  anthropicApiKey: '',
  claudeModel: 'claude-opus-5-5',
};

let local = {};
const localPath = path.join(ROOT, 'config.local.json');
if (existsSync(localPath)) {
  try { local = JSON.parse(readFileSync(localPath, 'utf8')); } catch (e) { console.warn('config.local.json inválido:', e.message); }
}

export const config = { ...defaults, ...local };
config.ninjaCacheMinutes = Math.max(10, Number(config.ninjaCacheMinutes) || 30);

export const USER_AGENT = `poe2-market-hub/0.1 (personal non-commercial tool${config.contact ? `; contact: ${config.contact}` : ''})`;
