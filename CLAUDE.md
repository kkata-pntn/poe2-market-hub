# Instruções para o Claude (vale para o Claude dos DOIS donos do projeto)

Projeto: **PoE2 Market Hub** — app local (Node; única dependência: `@anthropic-ai/sdk`, para o botão opcional "Ler com Claude") com informações de mercado do Path of Exile 2.
Dois donos editam o mesmo repositório Git, cada um com o seu Claude. Responda em português.

## Antes de mexer
1. `git pull --rebase` (ou `.\scripts\sync.ps1`) para pegar o que o outro fez.
2. Para mudanças grandes, crie um checkpoint antes: `.\scripts\checkpoint.ps1 "descrição"`.

## Depois de mexer
1. Atualize `CHANGELOG.md` (seção "Não lançado", com data e autor).
2. Commit pequeno e descritivo em português, prefixos: `feat:`, `fix:`, `dados:`, `docs:`, `chore:`.
   No corpo do commit coloque `Autor: <nome do dono>` para ficar claro quem pediu.
3. Só faça `push` / `sync.ps1` quando o dono pedir.
4. Rode `npm test` se mexeu no parser ou em `public/js/lib/`.

## Regras de ToS (NÃO NEGOCIÁVEIS — o objetivo é ninguém tomar ban)
- **Discord / The Forbidden Trove**: nunca ler o Discord por automação (self-bot, token de usuário, raspagem pelo navegador, extensões). Dados do TFT entram só por **copiar e colar manual** ou pelo **bot oficial** (`server/discord.js`), que lê SOMENTE o canal do servidor do grupo para onde os donos encaminham anúncios manualmente (guia em `docs/discord-bot.md`). O bot nunca entra no TFT sem convite dos admins, só faz leitura e nunca usa token de usuário. O token fica só em `config.local.json`: nunca imprimir, logar, commitar ou enviar ao frontend. Não salvar nomes de usuário.
- **Trade oficial (pathofexile.com/trade2)**: nunca chamar a API do trade por código (não é API pública documentada — Termos GGG seção 7i). Só gerar **links** que o usuário abre. Valores automáticos vêm do poe.ninja.
- **API oficial da GGG**: só endpoints da documentação (https://www.pathofexile.com/developer/docs), com OAuth e User-Agent no formato `OAuth {clientId}/{versão} (contact: ...)`.
- **poe.ninja**: só endpoints de **economia** (`/poe2/api/economy/...`), sempre pelo proxy `server/ninja.js` (cache ≥ 10 min, 1 requisição por vez). API de builds/perfis/personagens é PROIBIDA.
- **Claude (API da Anthropic)**: só `server/claude.js` chama a API; manda apenas o TEXTO dos anúncios (sem nomes de usuário) e o resultado sempre passa por revisão humana antes de salvar. A chave (`anthropicApiKey`) fica só em `config.local.json` — nunca imprimir, logar, commitar ou enviar ao frontend. Nunca chamar a API em testes (custa dinheiro).
- Nenhuma automação que interaja com o jogo, leia a tela/logs do jogo ou mande inputs.
- Toda tela pública deve manter o aviso "não afiliado à Grinding Gear Games".
- Ao adicionar uma fonte nova, registre em `data/sources.json` com o campo `tos`.

## Mapa do código
- `server/index.js` — servidor HTTP (127.0.0.1:5173), rotas `/api/*` e arquivos estáticos.
- `server/ninja.js` — proxy + cache do poe.ninja. `server/git.js` — histórico e auto-commit de dados.
- `public/js/app.js` — roteador e menu. Seções em `public/js/sections/*.js` (cada uma exporta `render(el)`).
- `server/claude.js` — leitura opcional dos anúncios com o Claude (saída JSON estruturada). Guia: `docs/leitura-com-claude.md`.
- `public/js/lib/tft-parser.js` — parser dos anúncios colados. `public/js/lib/trade.js` — gerador de links do trade.
- `data/sections.json` — seções "em breve" (placeholders). Para preencher uma: crie `public/js/sections/<id>.js`, registre em `ROUTES` no `app.js` e mude o status para `ativo`.
- `data/sources.json` — catálogo de fontes. `data/tft/entries.json` — anúncios importados.
- `cache/` (ignorado pelo Git) — respostas do poe.ninja. `config.local.json` (ignorado) — contato do User-Agent.

## Liga atual (atualize quando mudar)
- Evento 0.5.5: **Forbidden Rites** (desde 04/09/2026). Liga permanente 0.5: **Runes of Aldur**.
- 1.0 previsto para 11/12/2026 — conferir o nome da nova liga em `/api/meta` (poe.ninja lista a liga atual primeiro).
