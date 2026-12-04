# Bot do Discord: anúncios do TFT com um clique

## Como funciona (e por que é permitido)
1. Você vê um anúncio útil no The Forbidden Trove → **botão direito → Encaminhar** → canal do servidor de vocês.
   Encaminhar é uma ação manual sua, normal no Discord.
2. Um **bot oficial** (criado no Developer Portal, com token de bot) lê **somente o servidor de vocês**.
3. No app: *Bulk & Serviços → Importar do Discord → Buscar mensagens novas*. Você revisa e salva.

Nada lê o TFT direto e a sua conta nunca é automatizada. **Nunca** coloque um token de usuário no app:
isso seria self-bot e dá ban.

## Configurar (uma vez, uns 10 minutos)

### 1. Criar o bot
1. Acesse https://discord.com/developers/applications e entre com a sua conta.
2. **New Application** → nome, ex.: `PoE2 Hub Bot` → aceite os termos → *Create*.
3. Menu **Bot**:
   - Desligue **Public Bot**, para só você poder adicionar o bot a servidores.
   - Ligue **Message Content Intent**. Sem isso o bot recebe as mensagens vazias.
   - Clique **Reset Token** → copie o token e guarde. Ele aparece uma vez só.
     O token é uma senha: não mande em chat público, print ou Git.

### 2. Colocar o bot no servidor de vocês
1. Menu **OAuth2 → URL Generator**: marque o escopo `bot` e as permissões **View Channels** e
   **Read Message History**.
2. Abra o link gerado, escolha o seu servidor e clique em *Autorizar*.
3. Crie um canal, ex.: `#tft-anuncios`, e confira que o bot consegue vê-lo.
   No Discord o bot aparece como *offline*. É normal, porque o app só consulta o canal quando você clica.

### 3. Pegar o ID do canal
1. Discord → Configurações → Avançado → ligue **Modo desenvolvedor**.
2. Botão direito no canal `#tft-anuncios` → **Copiar ID do canal**.

### 4. Ligar no app
1. Na pasta do projeto, copie `config.local.example.json` para `config.local.json`.
   Se já existir, só acrescente os campos abaixo.
2. Preencha:
   ```json
   {
     "discordBotToken": "o token do passo 1",
     "discordChannelId": "o ID do passo 3"
   }
   ```
3. Reinicie o app (`Ctrl+C` e `npm start`). Na aba *Importar do Discord* deve aparecer
   "Bot PoE2 Hub Bot lendo #tft-anuncios".

`config.local.json` está no `.gitignore`, então o token nunca vai para o GitHub.

## Uso em dupla
- Os dois encaminham anúncios para o mesmo canal.
- O amigo pode usar o mesmo bot. Passe o token a ele por mensagem privada, nunca pelo repositório.
- Mensagens já revisadas ficam em `data/tft/discord-seen.json`, que é sincronizado pelo Git.
  Assim um não importa de novo o que o outro já importou.
- Se o token vazar: Developer Portal → Bot → **Reset Token** e atualize o `config.local.json` dos dois.

## Limites
- O app lê as últimas ~300 mensagens do canal a cada clique.
- Não há leitura em segundo plano: o canal só é consultado quando alguém clica no botão.
