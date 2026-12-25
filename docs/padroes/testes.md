# Testes

Todo comportamento novo ou alterado vem com teste no mesmo PR, no nível mais simples que o cubra. Teste em excesso também é erro: o app ainda vai mudar muito, principalmente no design, e cada teste a mais precisa ser mantido. A CI roda lint, tipos, testes unitários, build e testes ponta a ponta a cada PR.

| Tipo | Quando | Onde | Ferramenta |
|---|---|---|---|
| Unitário | Funções puras de `lib/` e de `features/` | Ao lado do arquivo, `*.test.ts` | Vitest |
| Componente | Telas e componentes: o que aparece, o que acontece ao clicar ou digitar | Ao lado do arquivo, `*.test.tsx` | Vitest, Testing Library, `user-event` |
| Integração | Só pontos sensíveis: sessão e login, rascunho, envio da visita, permissões de administrador | Ao lado do arquivo, `*.test.tsx`, com a rota inteira e a API simulada | Vitest, Testing Library |
| Ponta a ponta | Só processos críticos, no celular e no computador | `e2e/*.spec.ts` | Playwright |

## Quanto testar

- **Unitário e de componente são o padrão.** Na dúvida entre dois níveis, vale o mais simples.
- **Ponta a ponta só para processo crítico:** entrar e criar conta; publicar visita; não perder nem duplicar uma visita quando a conexão ou o login cai; cadastro de restaurante pelo administrador. A meta é ficar em torno de 20 cenários no total. Um cenário fora dessa lista exige perguntar ao humano.
- **Medida visual não vira teste permanente:** alinhamento, altura, cor, foco, rolagem e salto no carregamento são conferidos no navegador a cada entrega, só nas telas que mudaram. Fica automático apenas um mínimo de acessibilidade: vidro opaco com mais contraste ou menos transparência, contraste do texto no topo e 320 px sem rolagem lateral.
- **Defeito corrigido** ganha teste quando é de regra ou de processo crítico. Defeito só visual é conferido e registrado no relato.
- Os testes ponta a ponta anteriores a esta regra, de 25/12/2026, serão reduzidos numa tarefa própria.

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
