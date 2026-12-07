# Testes

Todo código novo ou alterado vem com testes no mesmo PR. A CI roda lint, tipos, testes unitários, build e testes ponta a ponta a cada PR.

| Tipo | Quando | Onde | Ferramenta |
|---|---|---|---|
| Unitário | Funções puras de `lib/` e de `features/` | Ao lado do arquivo, `*.test.ts` | Vitest |
| Componente | Telas e componentes: o que aparece, o que acontece ao clicar ou digitar | Ao lado do arquivo, `*.test.tsx` | Vitest, Testing Library, `user-event` |
| Ponta a ponta | Fluxos principais no navegador, no celular e no computador | `e2e/*.spec.ts` | Playwright |

## Convenções

- Buscar elementos como a pessoa vê: `getByRole`, `getByLabelText`, `getByText`. Nada de seletor por classe.
- Chamadas à API nos testes de componente são simuladas; nunca chamam a API real nem o Supabase.
- Testes de rota usam `createMemoryRouter` com as `routes` de `app/router.tsx`, pelo `renderRota` de `src/test/renderRota.tsx`.
- O Supabase e a API são simulados com `vi.mock('@/lib/supabase', () => import('@/test/supabaseMock'))` e `vi.mock('@/lib/api', () => import('@/test/apiMock'))`; `aoChamar` define a resposta de cada rota da API.
- Os testes ponta a ponta rodam sem API e sem Supabase: o `playwright.config.ts` passa endereços locais falsos nas variáveis `VITE_` do build, e cada teste responde às chamadas com `page.route` (`e2e/simulacao.ts`).
- Um comportamento por teste, com nome que descreve o comportamento.

## Como rodar

| Comando | Roda |
|---|---|
| `npm test` | Unitários e de componente |
| `npm run test:watch` | O mesmo, observando mudanças |
| `npm run test:e2e` | Playwright; na primeira vez, `npx playwright install chromium` |
