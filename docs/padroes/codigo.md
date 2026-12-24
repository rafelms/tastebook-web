# Padrões de código

## Stack (definida em 07/12/2026)

| Peça | Escolha |
|---|---|
| Base | React 19, TypeScript 5.9 estrito, Vite 8 |
| Rotas | React Router 8, modo de dados (`createBrowserRouter`) |
| Dados do servidor | TanStack Query 5 |
| Cliente da API | `openapi-fetch` com tipos gerados por `openapi-typescript` |
| Login | `@supabase/supabase-js`, só Auth |
| Visual | Tailwind CSS 4, componentes no padrão shadcn/ui (Radix, `class-variance-authority`, `tailwind-merge`), ícones Lucide, fonte Inter. Detalhe em [design-system.md](../design/design-system.md) |
| PWA | `vite-plugin-pwa` |
| Lint | Oxlint |
| Testes | Vitest, Testing Library e Playwright |

- TypeScript fica na 5.9 porque o `openapi-typescript` ainda não aceita a 7.

## Estrutura de pastas

| Pasta | O que vai | O que não vai |
|---|---|---|
| `app/` | `App`, rotas, `QueryClient`, provedores | Telas e regras |
| `pages/` | Uma tela por rota, que só compõe componentes de `features/` e `components/` | Chamadas diretas à API |
| `features/<assunto>/` | Componentes, hooks (`useMeuPerfil`, `useBuscarCidades`) e chamadas à API de um assunto | Código usado por outro assunto |
| `components/ui/` | Componentes base no padrão shadcn (botão, campo, cartão, chip) | Regras de um assunto |
| `components/brand/`, `components/layout/` | Logo e casca do app com a navegação | Regras de um assunto |
| `mocks/` | Dados provisórios de uma tela, importados só por `pages/` | Qualquer coisa que fique depois de a API existir |
| `lib/` | `api.ts`, `supabase.ts`, `env.ts`, utilitários e o que mais de um assunto usa, inclusive hooks e chamadas à API (`cidades.ts`) | Componentes e código de um assunto só |
| `api/schema.d.ts` | Tipos gerados do OpenAPI | Edição à mão |

Os assuntos espelham os módulos da API: `contas`, `social`, `restaurantes`, `visitas`, `feed`, `ranking`, `moderacao`. Um assunto não importa o interior de outro; o que for compartilhado sobe para `components/` ou `lib/`.

## Chamadas à API

- Sempre pelo `api` de `lib/api.ts`, que acrescenta o token do Supabase no cabeçalho `Authorization`.
- Cada chamada fica num hook do assunto com `useQuery` ou `useMutation`, com chave de query estável (`['contas', 'me']`).
- Erros da API chegam como `ProblemDetail` (`title`, `detail`, `errors` por campo). A tela mostra o `detail` ou o erro do campo; nunca a resposta crua.
- Listas paginadas seguem o formato da API (`items`, `page`, `size`, `totalItems`, `totalPages`) ou cursor, conforme o endpoint.

## Estilo

- Mobile first; menu lateral a partir de `lg:` (1024 px) e terceira coluna a partir de `xl:` (1280 px).
- Tema claro por padrão, com escolha da pessoa (`lib/tema.ts` e `public/tema.js`); o prefixo `dark:` segue a classe `dark` do `<html>`.
- Só os tokens semânticos de `src/index.css`, nunca hexadecimal em componente.
- Regras de interface e acessibilidade na seção 6 do [AGENTS.md](../../AGENTS.md) e no [PRD do front](../produto/prd.md).
- Sem comentários no código.
