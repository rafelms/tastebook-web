# Canvas das telas

Todas as telas do Tastebook web ficam num canvas só do Claude Design: [Tastebook: telas do app](https://claude.ai/artifact/J26dEDGcjkkBe5LLKdvPfH). Ele é privado da conta do humano; as sessões do time, abertas nessa conta, conseguem ler.

| Página | O que entra | Quando sai |
|---|---|---|
| Em produção | Fotos das telas que estão na `main`, com dados fictícios | Quando a tela muda ou deixa de existir |
| Em teste | Proposta de tela, tela em implementação ou no QA | Quando o PR da tela é mesclado |
| Desenhos aprovados | Desenho do visual anterior, já substituído, para comparação | Não sai |
| Desenhos aprovados: Liquid Glass | Desenho do visual atual, já publicado, para comparação | Não sai |

## Regras

- Proposta de tela nova entra neste canvas, na página Em teste, nunca em outro artifact. A nota da página diz a situação de cada uma: esperando aprovação, em implementação ou no QA.
- Todos os agentes do front podem conferir. Só o supervisor altera, para uma edição não apagar a outra.
- Depois de cada merge que muda uma tela, o supervisor refaz as fotos dela, atualiza Em produção, com o commit e a data na nota, e passa o desenho de Em teste para Desenhos aprovados.
- Cada tela aparece no celular claro, no celular escuro e no computador claro.
- O humano pode mexer no canvas a qualquer momento: ler a versão atual antes de alterar.
- Nada de dado de pessoa real, senha ou foto tirada do site com dados verdadeiros.

## Como atualizar as fotos

O script [capturar.mjs](capturar.mjs) abre o front com a API simulada e fotografa as telas. A pasta de destino fica fora do repositório.

```bash
export VITE_API_URL=http://127.0.0.1:8080
export VITE_SUPABASE_URL=http://127.0.0.1:54321
export VITE_SUPABASE_PUBLISHABLE_KEY=chave-publica-falsa
npx vite build
npx vite preview --port 4373 --strictPort
```

Em outro terminal, todas as telas ou só as escolhidas:

```bash
node desenvolvimento/telas/capturar.mjs http://localhost:4373 /tmp/fotos
node desenvolvimento/telas/capturar.mjs http://localhost:4373 /tmp/fotos restaurante buscar
```

Se o navegador do Playwright foi instalado só na pasta do projeto, use `PLAYWRIGHT_BROWSERS_PATH=0`. Tela nova ou rota nova entra na lista `telas` do script; resposta nova da API, na função `resposta`.

Depois, o supervisor confere as fotos, envia as imagens ao canvas e atualiza os arquivos `project/producao-<tela>-<variante>.dc.html` e o tamanho de cada um em `project/canvas.json`.
