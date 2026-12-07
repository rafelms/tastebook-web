# AGENTS.md

Guia para qualquer agente de IA que trabalhe neste repositório, o front web do Tastebook. Leia este arquivo inteiro antes de qualquer tarefa e siga as referências antes de escrever código.

## 1. Como trabalhar

- **A documentação manda.** Antes de implementar, leia os documentos da seção 2 que tocam a tarefa. O produto, a arquitetura geral e o contrato da API são definidos no repositório da API, [rafelms/tastebook](https://github.com/rafelms/tastebook).
- **Nunca decidir sozinho.** Se o que você pretende fazer não está previsto na documentação ou vai contra ela, pare e pergunte ao humano responsável pela sessão.
- **Inconsistência encontrada = pergunta.** Se dois documentos se contradizem, ou se o código diverge da documentação, descreva a inconsistência ao humano. Não corrija por conta própria.
- **Fora deste projeto, nada sem autorização.** Não altere arquivos, repositórios, contas ou configurações fora desta pasta sem pedir e explicar o motivo.
- **Registrar a sessão.** Ao fim de cada sessão, crie ou atualize o relatório em `desenvolvimento/sessoes/AAAA-MM-DD.md`.

## 2. Mapa da documentação

| Assunto | Documento |
|---|---|
| Produto, requisitos, identidade visual | [PRD no repositório da API](https://github.com/rafelms/tastebook/blob/main/docs/produto/prd.md) |
| Arquitetura geral e etapas do MVP | [system design](https://github.com/rafelms/tastebook/blob/main/docs/arquitetura/system-design.md) e [etapas](https://github.com/rafelms/tastebook/blob/main/desenvolvimento/README.md) |
| Padrões de código do front | [docs/padroes/codigo.md](docs/padroes/codigo.md) |
| Testes | [docs/padroes/testes.md](docs/padroes/testes.md) |
| Segurança e segredos | [docs/padroes/seguranca.md](docs/padroes/seguranca.md) |
| Etapas e relatórios de sessão do front | [desenvolvimento/README.md](desenvolvimento/README.md) |

## 3. Git e GitHub

- **Commit, push, PR e merge só com autorização explícita do humano**, a cada vez.
- **Sem co-autoria de IA.** Não adicionar `Co-Authored-By` de agente nem rodapés do tipo "Generated with" em commits ou PRs.
- Não pedir review de PR a ninguém por enquanto.
- Nada de `push --force` ou merge direto na `main`; tudo entra por PR com a CI verde.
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
  components/           componentes visuais reutilizados por vários assuntos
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
- Visual com Tailwind e as cores da paleta Brasa Moderna definidas em `src/index.css`. Tema claro e escuro, mobile first, alvos de toque de pelo menos 44 px e rótulos em botões de ícone.
- Textos da interface em português do Brasil, no tom do PRD.

## 6. Testes

Todo código novo ou alterado vem com testes. Unitários e de componente com Vitest e Testing Library, ao lado do arquivo testado (`*.test.ts(x)`); fluxos completos com Playwright em `e2e/`. Detalhe em [docs/padroes/testes.md](docs/padroes/testes.md).

## 7. Segurança

- Segredos só em variáveis de ambiente, sem valores no código. Modelo em `.env.example`.
- Tudo que começa com `VITE_` vai para o navegador: só valores públicos (URL da API, URL e chave pública do Supabase). Nunca a chave `service_role` ou qualquer segredo.
- Nada de `dangerouslySetInnerHTML` com conteúdo de usuário. Detalhe em [docs/padroes/seguranca.md](docs/padroes/seguranca.md).

## 8. Comandos

Exige Node.js 22.12 ou mais novo.

| Comando | Faz |
|---|---|
| `npm run dev` | Sobe o front em desenvolvimento |
| `npm run lint` | Oxlint |
| `npm run typecheck` | Checagem de tipos |
| `npm test` | Testes unitários e de componente |
| `npm run test:e2e` | Testes ponta a ponta (gera o build e usa o preview) |
| `npm run build` | Build de produção com o service worker do PWA |
| `npm run api:types` | Gera `src/api/schema.d.ts` a partir da API local em `localhost:8080` |
