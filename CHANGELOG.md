# Changelog

Formato: cada entrada com data, autor e o que mudou. Mudanças de dados feitas pela interface
(importação/remoção de anúncios) viram commits automáticos e não precisam entrar aqui.

## Não lançado
- 2026-12-04 (Claude, a pedido do dono): guia `docs/entrar-no-projeto.md` para o segundo dono entrar pelo GitHub.
  `docs/claude.md` virou `docs/leitura-com-claude.md` (no Windows o nome antigo era lido como instruções do Claude).
- 2026-12-04 (Claude, a pedido do dono): botão "✦ Ler com Claude" no importador (bot e texto colado). O servidor manda
  só o texto dos anúncios para a API da Anthropic e recebe item, quantidade, preço, base, raridade, ilvl, corrupção,
  confiança e uma nota; tudo passa pela prévia antes de salvar. Opcional e pago à parte; guia em `docs/leitura-com-claude.md`.
  Nova dependência: `@anthropic-ai/sdk` (rode `npm install`).
- 2026-12-04 (Claude): bot oficial do Discord que lê o canal do servidor do grupo. Anúncios do TFT encaminhados para lá
  entram no importador com um clique. Mensagens revisadas ficam em `data/tft/discord-seen.json` para não repetir.
  Guia em `docs/discord-bot.md`.

## 0.1.0 — 2026-12-04 (Claude, a pedido do dono)
- Estrutura inicial: servidor Node local sem dependências, interface web com menu de seções.
- Economia (poe.ninja): todas as categorias de exchange e de únicos do PoE2, com cache de 30 min, filtro, ordenação, variação 7d e link para o trade oficial.
- Bulk & Serviços (TFT): importador de anúncios colados manualmente do Discord, comparação com o poe.ninja e link para o trade.
- Fontes & Bases de Dados: catálogo de sites com regras de uso (`data/sources.json`).
- Histórico & Backups: log de commits na tela, scripts de checkpoint, rollback, backup e sync.
- Seções em estrutura: Builds, Farms, Únicos, Gemas, Crafting, Flips, Serviços, Watchlist, Liga, Roadmap.
