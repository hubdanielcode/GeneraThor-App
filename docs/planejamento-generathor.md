# Planejamento do GeneraThor

## 1. Visão geral

O **GeneraThor** é uma aplicação web para popular, de forma dinâmica, projetos web do usuário. Em vez de usar seed estático, o gerador simula atividade de usuários reais, passando por autenticação, uso de funcionalidades e avaliação de UX, conforme as regras e limites definidos.

O objetivo principal é dar vida aos projetos-alvo e ajudar a validar comportamento, regras, autenticação e novas features no futuro.

## 2. Objetivos e motivação

- Popular projetos-alvo com atividade dinâmica e contínua.
- Simular comportamento de usuários reais, não apenas inserir dados no banco.
- Detectar features disponíveis nos projetos vinculados e exercitá-las.
- Avaliar UX e segurança durante a execução.
- Servir como treino de gerenciamento de IA: o usuário especifica, revisa e conduz; a IA executa.

## 3. Contexto

- Os projetos-alvo são projetos prontos, testados e publicados na Vercel, registrados no portfólio do usuário.
- O gerador atua pelos mesmos caminhos que um usuário normal usaria, para exercitar validação, autenticação e regras.
- O projeto passa a ser multiusuário: cada pessoa cria conta no GeneraThor e vincula os próprios projetos.
- Cada usuário só pode ver, controlar e pausar os próprios projetos.

### Projetos-alvo de referência citados no briefing

| Projeto | Tipo | Observações relevantes |
|---|---|---|
| PrismaHall | Casa de show | Autenticação própria, confirmação de e-mail por Brevo, compras com Stripe, perfil, reviews, medalhas, área admin. |
| Finanzy | Gestão financeira | Supabase Auth, transações, categorias, gráficos e filtros. |
| PetMatch | Adoção/cruza de pets | Supabase Auth, cadastro de tutor/pet, anamnese, perfis, avaliações/comentários. |
| QuizNight | Quiz | Sem login hoje; perguntas por APIs; ranking pode existir futuramente. |
| Codara AI | Análise de código por IA | Supabase Auth, chats/análises, histórico por conta; análises reais chamam Groq. |

## 4. Escopo

### 4.1 Dentro do escopo

- Autenticação do painel GeneraThor com Supabase Auth.
- Confirmação de e-mail.
- Páginas de login, cadastro e troca de senha.
- Homepage para visualizar projetos vinculados e comportamento do gerador.
- Página para pausar e retomar o gerador.
- Pausa válida apenas para os projetos do dono da conta.
- Testes.
- Validação com Zod.
- Cadastro/vínculo de projetos por conta.
- Verificação de posse do projeto antes de gerar tráfego.
- Detecção automática de features.
- Simulação de usuários ativos/inativos por projeto.
- Avaliação de UX de backend e frontend.
- Uso de agendador externo gratuito para manter atividade.
- Geração de conteúdo por IA (textos/códigos/reviews/comentários) com teto configurável.

### 4.2 Fora do escopo

- Qualquer item não citado explicitamente no briefing.
- Alterações nos arquivos/projetos em produção dos projetos-alvo.
- Uso de funções exclusivas de administrador nos projetos-alvo.
- Escrita direta no banco dos projetos-alvo como estratégia principal.
- Inferir regras não definidas; em caso de ambiguidade, parar e perguntar.

## 5. Comportamento esperado

### 5.1 Simulação de usuários

- Cerca de **30 a 300 usuários ativos simulados por projeto**.
- Além dos ativos, **10% a 12% de usuários inativos** por projeto.
- Deve haver usuário ativo durante as **24 horas do dia**.
- Nem todos os usuários interagem o tempo todo; cada usuário simulado deve ter rotina de sono de **6 a 8 horas**.
- Cada usuário deve usar pelo menos **3 features disponíveis** do projeto.
- Se o projeto tiver menos de 3 features, o usuário usa apenas as features existentes.
- As features disponíveis devem ser usadas de forma equivalente, respeitando a regra acima.
- Usuários simulados não devem usar funções exclusivas de administrador.

### 5.2 Atuação nos projetos-alvo

- O gerador age pelos mesmos caminhos que um usuário normal usaria.
- Em produção/Vercel, a validação é focada no backend/rotas acessíveis de forma estável.
- Localmente, na máquina do usuário, pode validar também o frontend com navegador.
- A simulação deve respeitar stacks, padrões, estrutura, dados, lógica e funcionamento dos projetos-alvo.

### 5.3 Avaliação de UX

- A avaliação de UX entra no escopo.
- Deve cobrir backend e frontend.
- Em ambiente local: pode avaliar interface visual/comportamento no navegador.
- Em ambiente Vercel: avalia backend (resultado de ações, tempo de resposta, erros e indicadores possíveis sem navegador).

## 6. Restrições, limites e segurança

### 6.1 Segurança

- Nunca apontar para ambiente que não seja 100% seguro, validado e testado.
- Credenciais sempre em server-side; nunca expor segredos no cliente.
- Não alterar projetos em produção.
- Gerador não deve usar funções de admin dos projetos-alvo.
- Proteção contra enumeração de contas: cadastro/login com dummy hash e duração mínima estável.
- Mensagens de erro seguras: códigos fixos, sem refletir entrada arbitrária.
- Sessão/cookies tratados corretamente, com redirects e feedbacks adequados.

### 6.2 Limites

- Máximo de **6 projetos por conta**.
- Limites por conta para recursos compartilhados (Groq/Brevo) devem existir e ser configuráveis; valores iniciais sugeridos: **200 chamadas de IA/dia por conta** e **100 e-mails/dia por conta**.
- Teto global de chamadas de IA configurável, com padrão conservador para não consumir cota necessária ao Codara AI.
- O ritmo do gerador deve respeitar rate limits dos projetos-alvo; não alterar rate limits dos projetos em produção.
- Vercel Hobby: cron nativo é limitado; usar **agendador externo gratuito** para disparos frequentes.

### 6.3 Pagamentos e Stripe

- Compras simuladas do PrismaHall devem considerar modo de teste do Stripe quando aplicável.
- Como não pode alterar produção e o webhook do Stripe controla estado real de pagamento, o pagamento pode ser **simulado/mockado no gerador** apenas para validar acesso a fluxos dependentes.
- A simulação não deve assumir que o pedido ficou pago no PrismaHall real sem confirmação do webhook.

## 7. Decisões tomadas

| Decisão | Status |
|---|---|
| Agir pelas mesmas rotas/caminhos de usuário normal, não direto no banco | Definida |
| Supabase Auth no painel e também para usuários simulados em projetos que usam Supabase | Definida |
| Avaliação de UX entra no escopo (backend + frontend) | Definida |
| Confirmação de e-mail via Supabase Auth/Brevo conforme projeto; gerador precisa ler caixa de entrada | Definida |
| Compras PrismaHall: Stripe em modo de teste; pagamento simulado/mock quando necessário | Definida |
| Gerador age em deploys de produção; “seguro” = testado e validado antes | Definida |
| Detecção de features automática | Definida |
| 30-300 usuários ativos por projeto + 10-12% inativos | Definida |
| Menos de 3 features: usa as existentes | Definida |
| Dummy hash vale para User Generator e comportamento alvo | Definida |
| Stack: Next.js App Router, TypeScript, Tailwind, Supabase, Zod, Vitest | Definida |
| Agendador externo gratuito (Vercel Hobby não atende 24h contínuo) | Definida |
| Ritmo do gerador maior/adequado; sem alterar rate limit dos projetos-alvo | Definida |
| Sem alterar arquivos em produção; PrismaHall limitado ao estável | Definida |
| E-mail de teste: serviço de teste; Brevo como remetente; caixa de entrada separada para leitura | Definida (detalhe do provedor a revisar) |
| Textos/códigos gerados por IA via Groq, teto configurável | Definida (decisão da IA, revisar) |
| Local valida front; Vercel valida back | Definida |
| Painel multiusuário: cada pessoa vincula e controla seus projetos | Definida |
| Prova de posse por token publicado pelo dono (`/.well-known/user-generator.txt` ou meta tag) | Recomendação aceita como “ok” |
| Campos de vínculo: nome, URL deploy, tipo autenticação, features detectadas; revisão/desmarque permitido | Recomendação aceita como “ok” |
| Cotas por conta de IA/e-mail, configuráveis | Recomendação aceita como “ok” |

## 8. Modelo de dados e permissões (alto nível)

### 8.1 Entidades principais

- **Conta do painel**: usuário autenticado no GeneraThor.
- **Projeto vinculado**: projeto de propriedade do usuário do painel.
- **Configuração do gerador**: estado pausado/ativo por dono.
- **Usuário simulado**: identidade fictícia usada no projeto-alvo.
- **Execução/atividade**: registros de ações, resultados, tempos e erros.
- **Verificação de posse**: token, status e última checagem.

### 8.2 Regras de acesso

- Cada conta acessa apenas seus próprios projetos e configurações.
- Pausa/retomada afeta apenas projetos do dono.
- RLS no banco para isolamento por `owner_id`.
- Operações sensíveis de verificação/controle devem ser feitas no servidor.

## 9. Verificação de posse de projeto

- Antes de gerar tráfego, o projeto deve ser verificado.
- O GeneraThor gera token único por vínculo.
- O dono publica o token em `/.well-known/user-generator.txt` ou meta tag.
- O gerador confere antes de agir e repete checagem periodicamente.
- Projetos do e-mail do dono (OWNER_EMAILS) podem ser isentos, conforme decisão operacional.
- Checagem segura: HTTPS pública, sem seguir redirect, validação de destino/IP privado, limite de tamanho/tempo, comparação segura.

## 10. Planejamento por etapas

### Etapa 1 — Base do painel (concluída)

**Entrega**
- Autenticação Supabase Auth: cadastro, confirmação, login, recuperação, troca de senha.
- Homepage com projetos e estado do gerador.
- Pausa/retomada por dono.
- Modelo multiusuário com RLS e limite de 6 projetos.
- Validação Zod, testes Vitest, estrutura base.

**Critério de pronto**
- Usuário cadastra/confirma/loga; sessão e redirects corretos.
- Dono vê apenas seus projetos.
- Pausa afeta apenas seus projetos.

### Etapa 2 — Verificação de posse (próxima/pronta para integrar)

**Entrega**
- Botão “Verificar agora”.
- Checagem do token em `/.well-known/user-generator.txt`/meta tag.
- Marcação segura de verificado no servidor.
- Rate limit por tentativa de verificação.

**Critério de pronto**
- Projeto só vira verificado com prova válida.
- Usuário não consegue forjar `verified_at` pelo cliente.

### Etapa 3 — Detecção automática de features

**Entrega**
- Leitura segura do projeto vinculado.
- Identificação de features por tipo de autenticação e comportamento observável.
- Persistência das features detectadas e revisão/desmarque pelo dono.

**Critério de pronto**
- Projeto verificado exibe features detectadas.
- Detecção não gera tráfego abusivo e respeita limites.

### Etapa 4 — Usuários simulados e caixa de e-mail

**Entrega**
- Geração de perfis simulados por projeto.
- Endereços de teste derivados (ex.: nome+número) em caixa controlada.
- Leitura de links de confirmação com acesso somente leitura.
- Controle de inativos (10-12%) e rotina de sono (6-8h).

**Critério de pronto**
- Contas simuladas confirmam e-mail quando necessário.
- Volume respeita tetos de e-mail.

### Etapa 5 — Adaptadores por projeto-alvo

**Entrega**
- Adaptador PrismaHall (limitado ao estável, sem alterar produção).
- Adaptadores para Finanzy, PetMatch, Codara AI, QuizNight.
- Execução por rotas/caminhos de usuário real.
- Sem ações de admin.

**Critério de pronto**
- Cada adaptador executa pelo menos 3 features, ou todas se houver menos de 3.
- Fluxos críticos passam com validação e tratamento de erro.

### Etapa 6 — Pagamentos e fluxos sensíveis

**Entrega**
- Estratégia de Stripe em teste onde aplicável.
- Mock/simulação de pagamento no gerador para fluxos dependentes, sem alterar produção.
- Registro claro do que foi simulado vs confirmado.

**Critério de pronto**
- Fluxos dependentes de pagamento podem ser exercitados no gerador.
- Relatório não afirma pagamento real no PrismaHall sem webhook.

### Etapa 7 — Avaliação de UX e observabilidade

**Entrega**
- Métricas de backend: sucesso/falha, tempo, erro, status.
- Métricas locais de frontend: fluxo, interação, erros visuais/comportamentais.
- Dashboard na homepage com estado e indicadores.

**Critério de pronto**
- Dono consegue ver comportamento por projeto e período.
- Indicadores ajudam a identificar falhas e lentidão.

### Etapa 8 — Agendamento e execução contínua

**Entrega**
- Integração com agendador externo gratuito.
- Janelas de execução respeitando sono, inativos e tetos.
- Retomada/pausa respeitada por dono.

**Critério de pronto**
- Há atividade distribuída ao longo de 24h.
- Pausa interrompe apenas projetos do dono.

### Etapa 9 — Segurança, cotas e hardening

**Entrega**
- Rate limit do painel.
- Tetos por conta e globais para IA/e-mail.
- Auditoria de ações sensíveis.
- Revisão SSRF, open redirect, enumeração, sessão, RLS.

**Critério de pronto**
- Testes de segurança cobrem cenários principais.
- Nenhuma credencial sensível exposta no cliente.

### Etapa 10 — Entrega incremental e revisão

**Entrega**
- Zip/base inicial e depois arquivos separados por feature.
- Revisão na ordem: Segurança -> UX -> Comportamentos e Lógica -> Estilo.
- Correções guiadas por evidência e decisão do usuário.

**Critério de pronto**
- Critérios de finalização do briefing atendidos.
- Usuário aprova cada etapa antes da próxima expansão.

## 11. Critérios de finalização

- Usuário consegue se cadastrar.
- Dados não vazam.
- Sessão e cookies são manejados corretamente.
- Redirects e feedbacks de erro funcionam.
- Interfaces e funcionalidades citadas no escopo estão testadas e funcionando sem produzir erro.
- Entrega inicial em `.zip` com estrutura base e funcionalidades mínimas.
- Após OK, entregas separadas por feature.

## 12. Padrão técnico e de código

- **Stack**: Next.js (App Router), React, TypeScript, Tailwind CSS, Supabase, Zod, Vitest.
- **Funções**: arrow functions.
- **Exports**: preferir `export { nome }`; export default/named apenas quando necessário.
- **Nomes**: descritivos, claros, sem abreviações desnecessárias.
- **Comentários**: português.
  - `// Texto` para comentários explicativos de decisão/porquê.
  - `/* - Texto - */` para separadores de seção.
- **Código**: inglês.
- **Arquitetura**: feature-based, alinhada ao padrão PrismaHall solicitado (schemas separados em `validations`, componentes organizados, rotas finas).

## 13. Riscos e pontos em aberto

- **PrismaHall sem alterar produção**: chamadas fora do navegador podem ser frágeis; adaptar apenas o que for estável.
- **Confirmação de e-mail em serviços externos**: depende de caixa de teste e limites do provedor.
- **Cotas compartilhadas**: sem enforcement por conta, uma conta pode consumir recurso das outras.
- **Pagamento simulado**: não equivale a confirmação real no Stripe/PrismaHall.
- **Vercel Hobby**: execução contínua depende de agendador externo.
- **Groq**: custo/limite por chamadas reais; precisa de teto conservador e configurável.
- **Prova de posse**: deve ser obrigatória para projetos de terceiros antes de gerar tráfego.

## 14. Checklist de revisão (ordem do usuário)

1. **Segurança**: credenciais, RLS, SSRF, open redirect, enumeração, sessão, rate limit.
2. **UX**: clareza, estados, feedbacks, acessibilidade, responsividade.
3. **Comportamentos e lógica**: regras de simulação, pausa, cotas, detecção, adaptação.
4. **Estilo**: consistência visual, Tailwind, componentes, acabamento.
