# GeneraThor — base inicial

Escopo desta entrega: autenticação (Supabase Auth), confirmação de e-mail, login, cadastro, recuperação e troca de senha, home com projetos vinculados, página de pausa/retomada, vínculo de projetos, **verificação de posse do projeto**, validação com Zod e testes.

Ainda NÃO inclui: detecção automática de features, motor de simulação, agendador, caixas de e-mail de teste, avaliação de UX completa.

## Configuração

1. `npm install`
2. Copie `.env.example` para `.env.local` e preencha.
3. Rode `supabase/migrations/001_init.sql` no SQL Editor do Supabase.
4. Rode `supabase/migrations/002_verification.sql` no SQL Editor do Supabase.
5. (Opcional, exige SMTP próprio como o Brevo) Supabase > Authentication > Email Templates. Sem SMTP, o template padrão funciona, pois a rota aceita `code` e `token_hash`.
6. Supabase > Authentication > URL Configuration: defina Site URL e Redirect URLs.
7. `npm run dev`

## Variáveis de ambiente

- `NEXT_PUBLIC_SUPABASE_URL`: URL do projeto Supabase.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: chave pública anon/publishable.
- `NEXT_PUBLIC_SITE_URL`: URL base da aplicação (ex.: `http://localhost:3000`).
- `SUPABASE_SERVICE_ROLE_KEY`: **somente servidor**. Usada para gravar o resultado da verificação de posse após checagem segura. Nunca exponha com `NEXT_PUBLIC`, nunca coloque no cliente e nunca commite.
- `OWNER_EMAILS`: lista separada por vírgula de e-mails cujos projetos são isentos da verificação de posse.

## Verificação de posse

- Ao vincular um projeto, o GeneraThor gera um `verification_token`.
- O dono publica esse token em `https://seu-dominio/.well-known/user-generator.txt`.
- O arquivo deve conter apenas o token.
- Na página de projetos, clique em **Verificar agora**.
- O servidor busca o arquivo apenas por HTTPS pública, bloqueia hosts/IPs privados, não segue redirect, limita tamanho/tempo e compara o token em tempo constante.
- Há rate limit de 1 tentativa por minuto por projeto.

## Segurança nesta base

- Sessão por cookies no servidor (`@supabase/ssr`), `getUser()` no middleware/servidor.
- Cadastro e login com dummy hash + duração mínima, resposta idêntica exista o e-mail ou não.
- Recuperação de senha com resposta genérica.
- Open redirect bloqueado em `/authentication/confirm`.
- Mensagens por código fixo (nada da URL é refletido na tela).
- RLS por dono em `projects` e `generator_settings`; limite de projetos aplicado no banco (trigger).
- Campos de verificação protegidos por trigger/revogação de update para cliente autenticado; gravação só via service role no servidor.
- Validação de URL pública HTTPS no cadastro de projeto.

## Comandos

- `npm run dev`
- `npm test`
- `npm run typecheck`

## Pontos para revisão

- O limite de 6 projetos está fixo no trigger SQL; a constante em `src/shared/utils/constants/limits.ts` controla a exibição.
- Rate limit do próprio painel (login/cadastro) ainda não existe.
- A verificação periódica automática entra com o agendador/motor.
- O limite de envio de e-mails do Supabase padrão é baixo; considere SMTP via Brevo no painel do Supabase.
