# Entrando no projeto (guia para o segundo dono)

Você vai ter uma cópia completa do PoE2 Market Hub no seu PC. Os dois editam o mesmo repositório no
GitHub e trocam as mudanças com um comando. Cada um pode usar o próprio Claude, que lê o `CLAUDE.md`
e segue as mesmas regras.

## 1. Uma vez só: instalar e entrar

1. Crie uma conta em https://github.com e passe o seu **nome de usuário** para o dono do repositório.
2. Instale:
   - **Node.js** (versão LTS): https://nodejs.org
   - **Git**: https://git-scm.com/download/win (pode aceitar tudo no padrão)
3. Abra o e-mail do GitHub (ou https://github.com/notifications) e **aceite o convite** para o
   repositório `kkata-pntn/poe2-market-hub`.
4. Diga ao Git quem você é (aparece no histórico). No PowerShell:
   ```powershell
   git config --global user.name "Seu Nome"
   git config --global user.email "SEU-ID+SEU-USUARIO@users.noreply.github.com"
   ```
   O e-mail "noreply" fica em GitHub → Settings → Emails (assim seu e-mail real não fica público).
5. Baixe o projeto numa pasta sua (ex.: Documentos):
   ```powershell
   cd $HOME\Documents
   git clone https://github.com/kkata-pntn/poe2-market-hub.git
   ```
   Na primeira vez o Git abre uma janela para entrar na sua conta do GitHub.

## 2. Abrir o app

Dê dois cliques em **`Iniciar PoE2 Hub.cmd`** dentro da pasta `poe2-market-hub`. Na primeira vez ele
instala o que falta sozinho e abre http://localhost:5173 no navegador. Para desligar, feche a janela preta.

Opcional: copie `config.local.example.json` para `config.local.json` e preencha o `contact`
(ex.: seu Discord). Esse arquivo é só seu e nunca vai para o GitHub.

## 3. No dia a dia

- **Antes de mexer** e **depois de mexer**, sincronize (baixa o que o outro fez e envia o seu):
  ```powershell
  .\scripts\sync.ps1
  ```
  (rode dentro da pasta do projeto). Se aparecer "alterações sem commit", peça ao seu Claude para fazer o commit.
- Anúncios que você importa pela tela já viram commit sozinhos; o `sync.ps1` envia para o outro.
- Para mudar o app com o Claude Code, abra a **pasta do projeto** no Claude Code. Ele lê o `CLAUDE.md`.

## O que NÃO é compartilhado (e por quê)

| Coisa | Onde fica | Por quê |
|---|---|---|
| Token do bot do Discord | `config.local.json` de quem criou o bot | É uma senha. Não passe adiante. Sem ele, use o "colar manualmente". |
| Chave da API do Claude | `config.local.json` de cada um | Cobra na conta de quem é dono da chave. |
| Cache do poe.ninja e ícones | pasta `cache/` | Cada PC baixa o seu. |

## Regras (resumo — detalhes no `CLAUDE.md`)
- Nada de automação no Discord com conta de usuário (self-bot). Só copiar/colar ou o bot oficial.
- Trade oficial: só links que você abre, nunca chamadas automáticas.
- poe.ninja: só a parte de economia.
