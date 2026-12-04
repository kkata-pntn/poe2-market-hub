# PoE2 Market Hub

App local com informações de mercado do Path of Exile 2: economia do poe.ninja, preços de bulk e serviços
do Discord The Forbidden Trove (importados manualmente), links prontos para o trade oficial e um catálogo de fontes.

> Ferramenta pessoal. Não é afiliada nem endossada pela Grinding Gear Games.

## Rodar
Requer Node.js 20+. Na primeira vez rode `npm install` (o atalho `Iniciar PoE2 Hub.cmd` faz isso sozinho). A única dependência é o SDK oficial da Anthropic, usado só pelo botão opcional "Ler com Claude" (veja `docs/leitura-com-claude.md`).

```powershell
npm start
```
Abra http://localhost:5173. O servidor só aceita conexões do próprio PC.

Opcional: copie `config.local.example.json` para `config.local.json` e coloque um contato seu
(o poe.ninja pede um contato no User-Agent). Esse arquivo não vai para o Git.

## Seções
| Seção | Estado |
|---|---|
| Início (taxas, altas/quedas) | pronto |
| Economia (poe.ninja): currency, omens, essências, runas, únicos… | pronto |
| Bulk & Serviços (TFT): importar, comparar com poe.ninja, link do trade | pronto |
| Fontes & Bases de Dados | pronto |
| Histórico & Backups | pronto |
| Builds, Farms, Únicos, Gemas, Crafting, Flips, Serviços, Watchlist, Liga, Roadmap | estrutura (em breve) |

## Anúncios do TFT com um clique (bot)
Encaminhe os anúncios do TFT para um canal do servidor de vocês. Um bot oficial lê esse canal e o app importa tudo.
Passo a passo em [docs/discord-bot.md](docs/discord-bot.md).

## Trabalhando em dupla (dois PCs, dois Claudes)
O projeto é um repositório **Git**. O log de alterações é o próprio histórico (`git log`, ou a tela *Histórico* do app),
mais o `CHANGELOG.md`. Para os dois editarem:

0. Em cada PC, uma vez só, diga ao Git quem você é (aparece no histórico):
   `git config --global user.name "Seu Nome"` e `git config --global user.email "seu-email"`.
1. Um de vocês cria um repositório **privado** no GitHub (ex.: `poe2-market-hub`) e convida o outro como colaborador.
2. Neste PC: `git remote add origin https://github.com/<usuario>/poe2-market-hub.git` e `git push -u origin main --follow-tags`.
3. No PC do amigo: siga o passo a passo em [`docs/entrar-no-projeto.md`](docs/entrar-no-projeto.md) (instalar, aceitar o convite, `git clone`, abrir o `Iniciar PoE2 Hub.cmd`).
4. No dia a dia: `.\scripts\sync.ps1` (baixa o do outro e envia o seu).

Cada Claude lê o `CLAUDE.md` automaticamente e segue as mesmas regras (commits, changelog, ToS).

## Voltar no tempo / backups
| O que | Comando |
|---|---|
| Criar ponto seguro | `.\scripts\checkpoint.ps1 "descrição"` |
| Desfazer um commit | `.\scripts\rollback.ps1 <hash>` |
| Voltar tudo a um checkpoint | `.\scripts\rollback.ps1 -To checkpoint-AAAAMMDD-HHMM` |
| Backup .zip completo | `.\scripts\backup.ps1` (ou `-Destino "D:\Backups"`) |

Rollback nunca apaga histórico: ele cria um commit novo e salva antes um checkpoint do estado atual.

## Regras de uso das fontes (resumo)
- **Discord/TFT**: só copiar e colar manual. Self-bots e raspagem são proibidos pelo Discord.
- **Trade oficial**: só links. Consultar a API do trade por código fere os Termos da GGG (7i).
- **poe.ninja**: só API de economia, com cache. API de builds é proibida para terceiros.
- Detalhes por fonte em `data/sources.json` e na tela *Fontes*.

## Testes
```powershell
npm test
```
