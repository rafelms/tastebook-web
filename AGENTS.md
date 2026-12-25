# AGENTS.md

Guia para qualquer agente de IA que trabalhe neste repositório, o front web do Tastebook. Leia este arquivo inteiro antes de qualquer tarefa e siga as referências antes de escrever código.

## 1. Como trabalhar

- **A documentação manda.** Antes de implementar, leia os documentos da seção 2 que tocam a tarefa. As regras de negócio, a arquitetura geral e o contrato da API são definidos no repositório da API, [rafelms/tastebook](https://github.com/rafelms/tastebook). A experiência, as telas e o visual são definidos aqui, no PRD do front e no design system.
- **Os documentos do front e da API não se misturam.** Este repositório não copia regras de negócio da API, e a API não guarda decisões de tela. Quando um precisa do outro, aponta com um link.
- **Nunca decidir sozinho.** Se o que você pretende fazer não está previsto na documentação ou vai contra ela, pare e pergunte ao humano responsável pela sessão.
- **Inconsistência encontrada = pergunta.** Se dois documentos se contradizem, ou se o código diverge da documentação, descreva a inconsistência ao humano. Não corrija por conta própria.
- **Fora deste projeto, nada sem autorização.** Não altere arquivos, repositórios, contas ou configurações fora desta pasta sem pedir e explicar o motivo.
- **Registrar a sessão.** Ao fim de cada sessão, crie ou atualize o relatório em `desenvolvimento/sessoes/AAAA-MM-DD.md`. No time de agentes do front, só o supervisor escreve esse relatório ([agentes.md](desenvolvimento/agentes.md)).

## 2. Mapa da documentação

| Assunto | Documento |
|---|---|
| Experiência, telas, navegação e acessibilidade do front | [docs/produto/prd.md](docs/produto/prd.md) |
| Cores, tipografia, componentes e layout | [docs/design/design-system.md](docs/design/design-system.md) |
| Produto e regras de negócio | [PRD do produto, no repositório da API](https://github.com/rafelms/tastebook/blob/main/docs/produto/prd.md) |
| Arquitetura geral e etapas do MVP | [system design](https://github.com/rafelms/tastebook/blob/main/docs/arquitetura/system-design.md) e [etapas](https://github.com/rafelms/tastebook/blob/main/desenvolvimento/README.md) |
| Padrões de código do front | [docs/padroes/codigo.md](docs/padroes/codigo.md) |
| Testes | [docs/padroes/testes.md](docs/padroes/testes.md) |
| Segurança e segredos | [docs/padroes/seguranca.md](docs/padroes/seguranca.md) |
| Canvas com todas as telas, em produção e em teste | [desenvolvimento/telas/README.md](desenvolvimento/telas/README.md) |
| Etapas e relatórios de sessão do front | [desenvolvimento/README.md](desenvolvimento/README.md) |

## 3. Git e GitHub

- **Commit, push, PR e merge só com autorização explícita do humano**, a cada vez.
- **Sem co-autoria de IA.** Não adicionar `Co-Authored-By` de agente nem rodapés do tipo "Generated with" em commits ou PRs.
- **Padrão de commits e PRs.** A mensagem do commit e o título do PR dizem o tipo da mudança: `tipo: descrição` ou `tipo(escopo): descrição`, em português. Exemplo: `feat(restaurantes): adiciona busca por cidade`. Quebra de contrato leva `!` antes dos dois-pontos. Vale a partir de 23/12/2026, sem reescrever commits já publicados. Tipos:
  - `feat`: funcionalidade nova;
  - `fix`: correção;
  - `hotfix`: correção urgente em produção;
  - `docs`: só documentação;
  - `refactor`: mudança interna sem alterar comportamento;
  - `test`: só testes;
  - `perf`: desempenho;
  - `build`: build e dependências;
  - `ci`: workflows;
  - `chore`: manutenção que não cabe nos outros.
- Não pedir review de PR a ninguém por enquanto.
- Nada de `push --force` ou merge direto na `main`; tudo entra por PR com a CI verde.
- **Trabalho em paralelo, um worktree por tarefa.** Quando dois ou mais agentes alteram o front ao mesmo tempo, mesmo que em pastas ou funcionalidades diferentes de uma mesma tela, cada tarefa tem o próprio worktree (`git worktree add`) e o próprio branch, criados a partir da `main` atualizada. Vale só para funcionalidades diferentes: tarefas da mesma funcionalidade não correm em paralelo, são feitas uma depois da outra, no mesmo branch ou depois do merge da anterior. O primeiro PR mesclado manda: o outro branch traz a `main` nova e roda os testes de novo antes do merge. O worktree é removido depois do merge, se não tiver mudança sem commit.
- **Limpeza de branches:** depois do merge, a `main` local é atualizada e o branch local é apagado (`git branch -d`; se o merge foi squash, `git branch -D` só depois de conferir que `git diff main <branch>` não mostra diferença). Branches remotos não são apagados.
- Nunca commitar chaves, tokens, senhas ou arquivos `.env`.

## 4. Estrutura de pastas

Organizada por assunto do negócio, espelhando os módulos da API (`contas`, `social`, `restaurantes`, `visitas`, `feed`, `ranking`, `moderacao`). Detalhe em [docs/padroes/codigo.md](docs/padroes/codigo.md).

```text
src/
  main.tsx              ponto de entrada
  app/                  App, rotas, QueryClient e provedores
  pages/                uma tela por rota, só composição
  features/<assunto>/   componentes, hooks e chamadas à API de um assunto
  components/ui/        componentes base no padrão shadcn (Button, Input, Card, Chip...)
  components/brand/     logo e marca
  components/layout/    casca do app e navegação (barra inferior, menu lateral)
  mocks/                dados provisórios, só enquanto a API da tela não existe
  lib/                  clientes (API, Supabase), leitura do ambiente, utilitários
  api/schema.d.ts       tipos gerados do OpenAPI da API, nunca editados à mão
  test/                 configuração dos testes
e2e/                    testes ponta a ponta (Playwright)
```

Criar um assunto que não está nessa lista exige perguntar ao humano.

## 5. Regras de código (resumo)

- TypeScript estrito; nada de `any`.
- A API é chamada só pelo cliente de `lib/api.ts`, tipado pelo `api/schema.d.ts`. Quando a API muda, rode `npm run api:types` com a API local no ar e commite o arquivo gerado.
- Dados do servidor ficam no TanStack Query; estado local com `useState`. Sem biblioteca de estado global sem perguntar.
- O Supabase é usado só para login. Dados sempre pela API Spring.
- Componentes pequenos, uma responsabilidade cada. Sem comentários no código; se um parecer necessário, sugira ao humano.
- Imports internos pelo apelido `@/` (`@/components/ui/button`).
- Textos da interface em português do Brasil, no tom do PRD do produto.

## 6. Interface, UI e UX

O Tastebook web é **mobile first, com uma versão acessível e confortável no computador**. Toda tela é pensada primeiro para o celular, numa mão só, e ganha colunas no computador sem mudar de lógica. Antes de criar ou mudar qualquer tela ou componente, leia o [PRD do front](docs/produto/prd.md) e o [design system](docs/design/design-system.md).

### Skills de design

Quando o agente tiver estas skills disponíveis, ele as usa em todo trabalho que muda o que a pessoa vê ou toca:

| Skill | Quando usar |
|---|---|
| `ui-ux-pro-max` | Antes de desenhar uma tela ou componente, e na revisão final: regras de acessibilidade, toque, layout, formulários, navegação e a lista de conferência antes de entregar. Use a stack `react` e `shadcn` nas buscas |
| `design` | Logo, ícones, identidade e peças visuais |
| `ui-styling` | Componentes shadcn com Tailwind, temas claro e escuro |
| `impeccable` | Avaliar uma página pronta ou em construção, fazer ponderações e buscar melhorias de hierarquia, clareza, acessibilidade e acabamento. As sugestões seguem o PRD do front e o design system; o que for contra eles, ou mudar o visual definido, vai ao humano antes de virar código |

Sem as skills, siga as regras abaixo e o PRD do front, que já trazem o essencial.

**Dúvida de como montar uma tela:** antes do código, a proposta é montada no Claude Design, no celular e no computador, e só é implementada depois da aprovação do humano. No time de agentes do front, quem monta é o supervisor.

**Canvas das telas:** as propostas e as fotos das telas publicadas ficam num canvas só, separadas em Em produção, Em teste e Desenhos aprovados. O link, as regras e como atualizar estão em [desenvolvimento/telas/README.md](desenvolvimento/telas/README.md).

### Conferir no navegador antes de aprovar

Toda mudança que altera uma tela ou componente é conferida no navegador antes de ser dada como pronta ou ir para aprovação. O agente pode usar a ferramenta de navegador do Claude Code (o navegador embutido do app ou o Claude in Chrome) para abrir o front rodando localmente (`npm run dev` ou `npm run preview`), navegar pelas telas, interagir e tirar prints. A conferência cobre:

- celular (375 px) e computador (1024 px e 1440 px);
- temas claro e escuro;
- navegação por teclado e foco visível;
- estados de carregando, vazio, erro e sucesso, quando a tela os tiver;
- console do navegador sem erros.

O que foi visto (prints e problemas encontrados) vai junto no relato da mudança. Os testes automatizados continuam obrigatórios; a conferência no navegador não os substitui.

### Regras

1. **Acessível por padrão (WCAG 2.2 AA).** Contraste de 4,5:1 em texto e 3:1 em ícones e bordas, nos dois temas; foco visível; navegação completa por teclado; HTML semântico (`main`, `nav`, `article`, `button` para ação e `a` para navegação); um `h1` por tela.
2. **Toque.** Alvos de pelo menos 44 × 44 px com 8 px entre vizinhos. Nada que dependa só de hover.
3. **Simples.** Uma ação principal por tela, texto curto, rótulos visíveis. Na dúvida entre mostrar e esconder, esconda o secundário atrás de um toque.
4. **Tokens, não cores soltas.** Só as classes semânticas do design system (`bg-primary`, `text-muted-foreground`); nada de hexadecimal ou cor do Tailwind (`orange-500`) em componente. Cor nova ou par novo exige conferir o contraste e registrar no design system.
5. **Padrão shadcn.** Componente base em `components/ui/`, com `cva` para variantes, `cn` para juntar classes, `data-slot` e `asChild` quando fizer sentido. Antes de escrever um componente, veja se o shadcn/ui tem um equivalente e adapte aos tokens. Comportamento complexo (diálogo, folha inferior, menu, abas) usa primitivas do Radix.
6. **Ícones só do Lucide**, nunca emoji. Botão só com ícone tem rótulo acessível.
7. **Formulários:** rótulo visível, erro embaixo do campo, teclado certo no celular, botão com estado de carregamento.
8. **Estados:** toda tela trata carregando (esqueleto), vazio, erro e sucesso, conforme o PRD do front.
9. **Movimento:** 150 a 300 ms, só `transform`, `opacity` e cores, respeitando `prefers-reduced-motion`.
10. **Responsivo:** sem rolagem horizontal da página, áreas seguras do celular respeitadas, zoom nunca bloqueado. Conferir em 375 px, 1024 px e 1440 px, nos temas claro e escuro.
11. **Fonte:** Inter, a única família, servida pelo site. Trocar a fonte é decisão do humano.

### Dados provisórios

Uma tela pode usar dados falsos de `src/mocks/` enquanto a API dela não existe. Só `pages/` importa de `mocks/`; o arquivo é listado em `src/mocks/README.md` e apagado no PR que liga a tela à API. Nunca usar nome, foto ou contato de pessoa real.

## 7. Testes

Todo comportamento novo ou alterado vem com teste, no nível mais simples que o cubra: unitário e de componente como padrão, integração só em pontos sensíveis e ponta a ponta só em processos críticos. Medida visual não vira teste permanente; é conferida no navegador a cada entrega. Unitários e de componente usam Vitest e Testing Library, ao lado do arquivo testado (`*.test.ts(x)`); os ponta a ponta usam Playwright em `e2e/`, no celular (Pixel 7) e no computador. Os testes buscam elementos pelo papel e pelo nome acessível (`getByRole`), o que também confere a acessibilidade. Detalhe em [docs/padroes/testes.md](docs/padroes/testes.md).

## 8. Segurança

- Segredos só em variáveis de ambiente, sem valores no código. Modelo em `.env.example`.
- Tudo que começa com `VITE_` vai para o navegador: só valores públicos (URL da API, URL e chave pública do Supabase). Nunca a chave `service_role` ou qualquer segredo.
- Nada de `dangerouslySetInnerHTML` com conteúdo de usuário. Detalhe em [docs/padroes/seguranca.md](docs/padroes/seguranca.md).

## 9. Comandos

Exige Node.js 22.22.2 ou mais novo (ver `engines` no `package.json`).

| Comando | Faz |
|---|---|
| `npm run dev` | Sobe o front em desenvolvimento |
| `npm run lint` | Oxlint |
| `npm run typecheck` | Checagem de tipos |
| `npm test` | Testes unitários e de componente |
| `npm run test:e2e` | Testes ponta a ponta (gera o build e usa o preview) |
| `npm run build` | Build de produção com o service worker do PWA |
| `npm run api:types` | Gera `src/api/schema.d.ts` a partir da API local em `localhost:8080` |
