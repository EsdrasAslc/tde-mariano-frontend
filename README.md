# AcademiaBank Management System — Frontend (`tde-mariano-front`)

Interface web do **AcademiaBank Management System**, desenvolvida em **Angular 22** como parte do projeto TDE. O design utiliza a paleta e os padrões visuais **Primer Light Classic**, priorizando legibilidade, consistência de tokens globais e acessibilidade (WCAG AA).

## Tecnologias

- **Angular 22** (Standalone Components, Signals, Native Control Flow, `NgOptimizedImage`, SSR)
- **TypeScript 6**
- **CSS Global com Design Tokens** (`Primer Light Classic`)
- **Tipografia & Ícones**: `Inter`, `JetBrains Mono` e `Material Symbols Outlined`
- **Vitest** para testes unitários

## Estrutura do Projeto

```text
.
├── public/
│   └── images/
│       ├── academiabank-emblem.svg   # Emblema institucional do AcademiaBank
│       └── university-library.png    # Imagem do painel visual da tela de login
├── src/
│   ├── app/
│   │   ├── components/
│   │   │   └── footer/               # Rodapé institucional reutilizável
│   │   ├── features/
│   │   │   └── auth/
│   │   │       └── login/            # Tela de login (Split Layout)
│   │   ├── app.routes.ts             # Rotas com lazy loading (/login)
│   │   └── app.ts                    # Componente raiz
│   ├── index.html                    # Fontes Google e metadados
│   └── styles.css                    # CSS global (tokens e primitivos Primer Light Classic)
├── angular.json
└── package.json
```

## Design System (`Primer Light Classic`)

Todos os tokens base e classes reutilizáveis estão centralizados em `src/styles.css`:

- **Superfícies**: `--color-surface` (`#f7f9ff`), `--color-surface-container-lowest` (`#ffffff`), `--color-surface-container-low` (`#f0f4fc`)
- **Texto**: `--color-on-surface` (`#171c22`), `--color-on-surface-variant` (`#424753`), `--color-fg-subtle` (`#6e7781`)
- **Bordas**: `--color-border-default` (`#d0d7de`), `--color-border-subtle` (`#eaecef`), `--color-outline-variant` (`#c2c6d6`)
- **Ações e Estados**: primário (`#0051ae` / `#0969da`), ação principal (`#1f883d` / `#1a7f37`), alerta (`#9a6700`) e erro (`#cf222e`)
- **Primitivos globais**: tipografia (`.text-headline-*`, `.text-body-*`, `.text-label-*`, `.text-code-*`), formulários (`.form-group`, `.form-label`, `.form-input`, `.form-checkbox`), botões (`.btn`, `.btn-primary`, `.btn-default`, `.btn-danger`), cards (`.box`), badges (`.badge-success`) e avisos (`.flash-*`).

## Rotas Disponíveis

| Rota | Componente | Descrição |
| --- | --- | --- |
| `/login` | `Login` (lazy-loaded) | Tela de autenticação *Sign In - AcademiaBank (Split Layout)* |
| `/` | Redireciona para `/login` | Rota padrão |

## Pré-requisitos

- **Node.js** 22+
- **npm** 10+

## Como Executar

1. Instale as dependências:

```bash
npm install
```

2. Inicie o servidor de desenvolvimento:

```bash
npm start
```

Acesse `http://localhost:4200/` no navegador.

## Scripts Úteis

| Comando | Descrição |
| --- | --- |
| `npm start` | Inicia o servidor de desenvolvimento (`ng serve`) |
| `npm run build` | Compila a aplicação para produção (browser + SSR) em `dist/` |
| `npm run watch` | Compila em modo desenvolvimento com rebuild automático |
| `npm test` | Executa os testes unitários com Vitest (`ng test`) |
| `npm run serve:ssr:tde-mariano-front` | Executa o servidor SSR compilado em `dist/` |
