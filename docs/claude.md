# Ler anúncios com o Claude (opcional)

O botão **✦ Ler com Claude** (aba *Bulk & Serviços → Importar do Discord*) manda o texto dos anúncios
para o Claude, que devolve cada anúncio organizado: item, quantidade, preço, se é por unidade ou total,
raridade, ilvl, corrompido, serviço/bulk, **confiança** e uma nota curta. Tudo aparece na prévia; nada é
salvo sem você revisar e clicar em "Salvar selecionados". Sem configurar, o botão fica desativado e o
leitor automático grátis continua funcionando.

## Custo
É a **API da Anthropic**, cobrada à parte da assinatura do Claude (Pro/Max). Você coloca saldo no
Claude Console. Com o modelo padrão (Claude Opus 5.5) fica em torno de US$ 0,01–0,02 por mensagem do
Discord. A tela mostra os tokens usados em cada leitura. Para gastar menos, troque `claudeModel` para
`claude-haiku-5-5` (bem mais barato, um pouco menos esperto em anúncio bagunçado).

## Como ativar (cada dono no seu PC)
**Opção 1 — login pelo navegador:** instale o `ant` (CLI da Anthropic — no Windows pelos zips em
https://github.com/anthropics/anthropic-cli/releases) e rode `ant auth login`. O app usa esse login sozinho.

**Opção 2 — chave da API (mais simples no Windows):**
1. Entre em https://platform.claude.com, crie uma API key e coloque créditos.
2. Abra `config.local.json` e adicione a linha `"anthropicApiKey": "sua-chave"` (você mesmo cola; nunca mande a chave no chat nem no Git).
3. Feche e abra o app de novo.

> Se o Claude Code avisar que o `/login` dele está expirando, rode `/login` antes de continuar —
> senão ele pode passar a usar a conta do Console e cobrar a conversa lá.

## Regras (ToS)
- Só o servidor do app chama a API; a chave nunca vai para o navegador, logs ou Git.
- Só o **texto** dos anúncios é enviado — sem nomes de usuário. A API não usa esses dados para treinar modelos.
- Continua valendo: o bot só lê o canal do servidor do grupo; o trade continua só com links.
- Se o modelo recusar um pedido, a API tenta automaticamente um modelo substituto (`fallbacks: "default"`).
