# AcademiaBank Management System — Front-end (`tde-mariano-front`)

Interface web do **AcademiaBank Management System**, desenvolvida em **Angular 22** com **RxJS**, **Signals**, **Standalone Components** e **SSR**. O design segue o sistema visual **Primer Light Classic**, priorizando legibilidade, consistência de tokens globais e acessibilidade (**WCAG AA**).

---

## Tecnologias

- **Angular 22** (Standalone Components, Signals, `input()`/`output()`, Native Control Flow `@if`/`@for`/`@switch`, `NgOptimizedImage`, SSR)
- **RxJS 7.8** (`HttpClient`, `BehaviorSubject`, `switchMap`, `forkJoin`, `takeUntilDestroyed`, interceptors funcionais)
- **TypeScript 6** (modo estrito)
- **CSS Global com Design Tokens** (`Primer Light Classic` em `src/styles.css`)
- **Tipografia & Ícones**: `Inter`, `JetBrains Mono` e `Material Symbols Outlined`
- **Vitest** para testes unitários (`ng test`)

---

## Estrutura do Projeto

```text
front-end/
├── public/
│   └── images/                        # Emblema, avatares e assets estáticos
├── src/
│   ├── app/
│   │   ├── components/                # Componentes compartilhados (header, footer, card-box, question-list-item)
│   │   ├── core/
│   │   │   └── auth/                  # AuthService, authInterceptor (JWT + refresh) e role.guards.ts
│   │   ├── features/
│   │   │   ├── admin/                 # Painel exclusivo do ADMIN (Cursos, Coordenadores, Disciplinas, Perfis)
│   │   │   ├── auth/                  # Login (split layout) e aceite de convite (/invite/:token)
│   │   │   ├── coordinator/           # Portal do Coordenador (revisão de provas, avisos/prazos, gestão do curso)
│   │   │   ├── dashboard/             # Fórum Acadêmico, métricas e banner de contribuição diária
│   │   │   ├── exam-assembly/         # Montagem de provas
│   │   │   ├── notifications/         # Central de notificações
│   │   │   ├── profile/               # Perfil público, conta e streak/missões
│   │   │   ├── question-repository/   # Repositório de questões e leitor/avaliação detalhada
│   │   │   └── question-studio/       # Estúdio de autoria de questões (Markdown/LaTeX, alternativas, taxonomia)
│   │   ├── app.config.ts              # Router, Hydration e provideHttpClient(withFetch, withInterceptors)
│   │   ├── app.routes.ts              # Rotas lazy-loaded protegidas por guards de perfil
│   │   └── app.ts                     # Componente raiz
│   ├── index.html                     # Fontes Google e metadados
│   └── styles.css                     # Tokens globais e primitivos Primer Light Classic
├── proxy.conf.mjs                     # Proxy de /api/* para o back-end (Docker e execução local)
├── angular.json
└── package.json
```

---

## Autenticação, Proxy e Guards

- **Proxy de API ([proxy.conf.mjs](proxy.conf.mjs)):** redireciona `/api/*` para `http://backend:8080` dentro do Docker ou `http://localhost:8080` localmente, removendo o prefixo `/api` (espelhando o Nginx Gateway).
- **Interceptor ([auth.interceptor.ts](src/app/core/auth/auth.interceptor.ts)):** anexa automaticamente `Authorization: Bearer <token>` nas requisições autenticadas e realiza renovação transparente via `POST /api/auth/refresh` quando recebe `401`.
- **Guards por perfil ([role.guards.ts](src/app/core/auth/role.guards.ts)):**
  - `adminGuard`: restringe `/admin/**` exclusivamente ao perfil `ADMIN` (`roleId = 1`).
  - `nonAdminGuard`: impede o `ADMIN` de acessar telas operacionais, redirecionando-o para `/admin/courses`.
  - `coordinatorGuard`: restringe `/coordinator/**` ao perfil `COORDENADOR` (`roleId = 2`).

---

## Rotas Disponíveis

| Rota | Guard | Descrição |
| --- | --- | --- |
| `/login` | Público | Tela de autenticação (*Sign In - AcademiaBank*) com validação de JWT e redirecionamento por `roleId` |
| `/invite/:token` | Público | Aceite de convite e cadastro docente/coordenador |
| `/admin/courses` | `adminGuard` | Gestão de Cursos Acadêmicos |
| `/admin/coordinators` | `adminGuard` | Alocação de Coordenadores e Links de Convite |
| `/admin/subjects` | `adminGuard` | Disciplinas Globais e Matriz Curricular |
| `/admin/profiles` | `adminGuard` | Perfis do Sistema (edição em lote com modal de confirmação) e Exclusão de Contas |
| `/dashboard` | `nonAdminGuard` | Fórum Acadêmico e feed de atividades |
| `/question-repository` | `nonAdminGuard` | Repositório de questões e visualização/avaliação (`/question-repository/question/:id`) |
| `/question-studio` | `nonAdminGuard` | Estúdio de criação/edição de questões (Markdown/LaTeX) |
| `/exam-assembly` | `nonAdminGuard` | Montagem de provas |
| `/notifications` | `nonAdminGuard` | Central de notificações |
| `/profile` e `/profile/streak` | `nonAdminGuard` | Perfil público, conta e ofensiva (*streaks*/missões) |
| `/coordinator/exams-review` | `coordinatorGuard` | Fila de revisão de provas |
| `/coordinator/announcements-deadlines` | `coordinatorGuard` | Avisos e prazos acadêmicos |
| `/coordinator/course-settings` | `coordinatorGuard` | Gestão do curso |

---

## Pré-requisitos e Execução

- **Node.js** 22+ e **npm** 10+ (ou execução via container `dev-frontend` no `infra/docker-compose.yml`).

```bash
npm ci
npm start
```

Acesse `http://localhost:4200/` (ou `http://localhost/` via Nginx Gateway).

---

## Scripts Úteis

| Comando | Descrição |
| --- | --- |
| `npm start` | Inicia o servidor de desenvolvimento (`ng serve`) com proxy `/api` |
| `npm run build` | Compila a aplicação (browser + SSR) em `dist/` |
| `npm run watch` | Compila em modo desenvolvimento com rebuild automático |
| `npm test` | Executa os testes unitários com Vitest (`ng test`) |
| `npm run serve:ssr:tde-mariano-front` | Executa o servidor SSR compilado em `dist/` |
