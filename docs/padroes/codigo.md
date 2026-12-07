# Padrões de código

## Stack (definida em 07/12/2026)

| Peça | Escolha |
|---|---|
| Base | React 19, TypeScript 5.9 estrito, Vite 8 |
| Rotas | React Router 7, modo de dados (`createBrowserRouter`) |
| Dados do servidor | TanStack Query 5 |
| Cliente da API | `openapi-fetch` com tipos gerados por `openapi-typescript` |
| Login | `@supabase/supabase-js`, só Auth |
| Visual | Tailwind CSS 4 com a paleta Brasa Moderna |
| PWA | `vite-plugin-pwa` |
| Lint | Oxlint |
| Testes | Vitest, Testing Library e Playwright |

- TypeScript fica na 5.9 porque o `openapi-typescript` ainda não aceita a 7.
- React Router fica na 7 porque a 8 exige Node 22.22, e a máquina de desenvolvimento usa 22.20. Atualizar o Node libera a troca.

## Estrutura de pastas

| Pasta | O que vai | O que não vai |
|---|---|---|
| `app/` | `App`, rotas, `QueryClient`, provedores | Telas e regras |
| `pages/` | Uma tela por rota, que só compõe componentes de `features/` e `components/` | Chamadas diretas à API |
| `features/<assunto>/` | Componentes, hooks (`useMeuPerfil`, `useBuscarCidades`) e chamadas à API de um assunto | Código usado por outro assunto |
| `components/` | Botões, campos, cartões e layout reutilizados por vários assuntos | Regras de um assunto |
| `lib/` | `api.ts`, `supabase.ts`, `env.ts`, utilitários puros | Componentes |
| `api/schema.d.ts` | Tipos gerados do OpenAPI | Edição à mão |

Os assuntos espelham os módulos da API: `contas`, `social`, `restaurantes`, `visitas`, `feed`, `ranking`, `moderacao`. Um assunto não importa o interior de outro; o que for compartilhado sobe para `components/` ou `lib/`.

## Chamadas à API

- Sempre pelo `api` de `lib/api.ts`, que acrescenta o token do Supabase no cabeçalho `Authorization`.
- Cada chamada fica num hook do assunto com `useQuery` ou `useMutation`, com chave de query estável (`['contas', 'me']`).
- Erros da API chegam como `ProblemDetail` (`title`, `detail`, `errors` por campo). A tela mostra o `detail` ou o erro do campo; nunca a resposta crua.
- Listas paginadas seguem o formato da API (`items`, `page`, `size`, `totalItems`, `totalPages`) ou cursor, conforme o endpoint.

## Estilo

- Mobile first; versão para computador com os prefixos `md:` e `lg:`.
- Tema claro e escuro pela preferência do sistema (`dark:`), com as cores de `src/index.css`.
- Alvos de toque de pelo menos 44 px, contraste AA, rótulo acessível em botão de ícone, navegação por teclado.
- Sem comentários no código.
