# Dados provisórios

Dados falsos para ver as telas antes de a API existir. Cada arquivo diz qual tela usa e sai daqui no PR que liga essa tela à API. Nada fora de `pages/` importa daqui.

| Arquivo | Tela | Sai quando |
|---|---|---|
| `feedPosts.ts` | Início (feed) | Etapa do feed liga `GET` do feed na API |
| `topSemana.ts` | Início, coluna lateral (Top 5 da semana) | Etapa do ranking liga o ranking na API |
