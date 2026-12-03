# Bluesky

Conecta ao Bluesky com uma senha de aplicativo para ler a linha do tempo inicial, notificações, perfis, tópicos, busca e serviços de rótulos, e publicar posts, respostas, citações, imagens e sequências após pré-visualização. Conecta via AT Protocol usando a senha armazenada no cofre do DSH (`BLUESKY_APP_PASSWORD`).

Não é um plugin oficial do Bluesky ou DeepSeek.

## Como usar

1. Crie uma senha de aplicativo no Bluesky em **Configurações → Privacidade e segurança → Senhas de aplicativo**.
2. No cartão **Bluesky** do DSH, salve seu usuário (ex.: `alice.bsky.social`), PDS opcional e idioma padrão do post, depois salve a senha de aplicativo.
3. Peça ao assistente para executar `bsky_status` para confirmar a conexão.
4. Use linguagem natural ou os comandos `/bluesky` e `/bsky`.

Exemplos:

- "Leia os posts recentes da minha linha do tempo no Bluesky"
- "Pesquise no Bluesky discussões sobre ferramentas CLI"
- "/bluesky post Olá pelo DSH"

## O que a IA reconhece

| Pedido | Ação | Ferramenta |
|---|---|---|
| Status da conexão | Verifica usuário, DID, PDS e expiração | `bsky_status` |
| Perfil | Lê seu perfil ou outra conta | `bsky_profile` |
| Linha do tempo | Lê a linha do tempo inicial | `bsky_timeline` |
| Notificações | Lê notificações e contagem não lida | `bsky_notifications` |
| Busca | Pesquisa posts públicos (`auto`, `ko`, `any`) | `bsky_search` |
| Pesquisa e rótulos | Busca posts/contas e consulta `app.bsky.labeler.getServices` | `bsky_research` |
| Tópico e respostas | Lê respostas de um URI `at://…` | `bsky_thread` |
| Postar / responder | Mostra prévia e publica após confirmação | `bsky_post` |
| Excluir | Mostra prévia e exclui seu post após confirmação | `bsky_delete` |

## O que pode fazer

| Recurso | Detalhes | Ferramentas / Comandos |
|---|---|---|
| Autenticação | Senha de aplicativo com reutilização de sessão | `bsky_status` |
| Leitura e busca | Linha do tempo, notificações, perfis, tópicos, busca, rótulos | `bsky_timeline`, `bsky_notifications`, `bsky_profile`, `bsky_thread`, `bsky_search`, `bsky_research` |
| Publicação | Até 300 grafemas, respostas, citações, 10 imagens e sequências de 10 posts | `bsky_post` |
| Exclusão | Exclui um post próprio após confirmação | `bsky_delete` |
| Comandos `/` | `/bluesky`, `/bsky` | `/bluesky`, `/bsky` |

As ferramentas de leitura não alteram sua conta; `bsky_post` e `bsky_delete` escrevem ou removem posts somente após confirmação.

## Limitações

- **Quantidade e tamanho**: Até 100 itens por consulta (padrão 20) em linha do tempo, notificações e busca; tópicos até profundidade 10 e 10 anteriores; post até 300 grafemas / 3.000 bytes, 3 tags de idioma, 10 autorrótulos, até 10 imagens (galeria a partir de 5, máx. 2.000.000 bytes cada), sequência de até 10 posts, 1 exclusão por chamada.
- **Limites de chamadas**: Login 30 por 5 min / 300 por dia; escrita 5.000 pts/h e 35.000/dia (3 pts por post); 3.000 HTTP por 5 min por IP. Em HTTP 429 não há repetição automática.
- **Login e permissões**: Busca pública, perfis públicos, tópicos e rótulos funcionam sem login; sua linha do tempo, notificações, perfil, publicação e exclusão exigem senha de aplicativo. Sem OAuth nem múltiplas contas.
- **Atualidade dos dados**: Reflete os dados do servidor Bluesky no momento da consulta.
- **Recursos não suportados**: Curtidas, repostagens, seguir contas, DMs e vídeos não são suportados; EXIF de imagens não é removido automaticamente.
- **Status do serviço**: Depende da API pública do Bluesky / AT Protocol.
- **Custo**: Gratuito; requer apenas uma conta Bluesky.
- **Privacidade e armazenamento**: Senha no cofre do DSH (`BLUESKY_APP_PASSWORD`) ou `~/.dsh/dsh-bluesky/app-password`; sessão em `~/.dsh/dsh-bluesky/session.json` (`0600`); registro de auditoria em `~/.dsh/dsh-bluesky/audit.ndjson`.
- **Região e idiomas**: Configurações e menu `/` oferecem todos os 9 idiomas do DSH; modos de busca `auto`, `ko`, `any`.
- **Rede**: Requer conexão com a internet (HTTPS).

## Informações de conexão

- Chave de credencial: `BLUESKY_APP_PASSWORD`
- Arquivos locais: `~/.dsh/dsh-bluesky/app-password`, `session.json`, `audit.ndjson`

## Desativar e remover

- Desligar **Bluesky** no DSH desativa as 9 ferramentas e os comandos `/`.
- Posts já publicados continuam no Bluesky; arquivos em `~/.dsh/dsh-bluesky/` e a senha no DSH devem ser removidos manualmente.
