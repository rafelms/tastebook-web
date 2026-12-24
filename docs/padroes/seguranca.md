# Segurança

## Segredos e variáveis de ambiente

- Valores só em variáveis de ambiente: `.env.local` na máquina e as variáveis do projeto na Vercel. Nunca no código nem em commit. Modelo em `.env.example`.
- Toda variável `VITE_` é embutida no JavaScript enviado ao navegador, então só valores públicos entram: `VITE_API_URL`, `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`. A chave `service_role` do Supabase nunca entra no front.
- `lib/env.ts` falha na hora se uma variável obrigatória faltar.

## Login e token

- O login é feito pelo SDK do Supabase; a sessão fica com o SDK, que renova o token sozinho.
- O token vai só para a API Spring, no cabeçalho `Authorization`, pelo `lib/api.ts`. Nunca em URL, log ou armazenamento próprio.
- A tela nunca decide sozinha o que a pessoa pode fazer: quem decide é a API. Esconder um botão é só conforto, não proteção.

## Dados guardados no navegador

- Em `localStorage`, além da sessão do Supabase e do tema, só duas coisas da nova visita:
  - o rascunho: restaurante, estrelas, pratos com nota e comentário, guardado quando há algo preenchido;
  - os envios sem confirmação (`src/lib/enviosSemConfirmacao.ts`): id do envio, id do restaurante e hora, para avisar antes de publicar de novo.
- As duas são presas ao id da conta, valem 24 horas, são apagadas ao sair da conta e quando outra conta entra, e são validadas na leitura. O rascunho também sai ao publicar ou ao sair sem publicar; a marca do envio, só quando a confirmação aparece na tela ou com a recusa certa da API, e é escrita antes de o pedido sair. Nada delas vai para URL, console ou serviço externo.
- Num aparelho compartilhado, depois de um login expirado as duas ficam no `localStorage` até outra conta entrar, ou até o app ser aberto depois do prazo; a tela nunca as mostra a outra conta.

## Conteúdo de usuário

- Texto de usuário é mostrado só como texto pelo React. Nada de `dangerouslySetInnerHTML`.
- Links vindos de usuário, se um dia existirem, só com `https:` e `rel="noopener noreferrer"`.

## Cabeçalhos

`vercel.json` define `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options` e `Permissions-Policy`. A Content Security Policy entra na etapa A, quando os domínios da API e do Supabase de produção estiverem definidos.

## Dependências

- Dependabot semanal para npm e GitHub Actions.
- CI de segurança: Semgrep, Trivy e Gitleaks, como na API.
