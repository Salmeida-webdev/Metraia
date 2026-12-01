# Metraia

Gestão visual de projetos, tarefas, prazos e dependências, com acesso por perfil.

## Desenvolvimento

- Node.js 22 ou superior
- `npm install`
- Copie `.env.example` para `.env.local` e preencha as variáveis necessárias
- `npm run dev`
- `npm run build`

## Arquitetura

- Next.js serve a interface e as rotas da aplicação no Netlify.
- Um Cloudflare Worker faz a ponte autenticada para o banco D1; a chave fica apenas nos segredos do Netlify e do Worker.
- A senha compartilhada entre os perfis é configurada como hash SHA-256 em `METRAIA_LOGIN_PASSWORD_SHA256`.
- `worker/db-bridge.js` aceita somente operações D1 autenticadas e não é chamado diretamente pelo navegador.

Não publique valores de `.env.local`. Arquivos de ambiente são ignorados pelo Git.
