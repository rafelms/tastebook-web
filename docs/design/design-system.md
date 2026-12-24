# Design system

Base visual do Tastebook web: tokens em `src/index.css`, componentes no padrão [shadcn/ui](https://ui.shadcn.com) em `src/components/ui/`, ícones [Lucide](https://lucide.dev). A experiência e os requisitos de acessibilidade estão em [docs/produto/prd.md](../produto/prd.md).

## 1. Tokens de cor

Os componentes usam só os nomes semânticos (`bg-primary`, `text-muted-foreground`), nunca um hexadecimal. O tema claro é o padrão. O escuro troca os valores das mesmas variáveis quando o `<html>` tem a classe `dark`, e o prefixo `dark:` segue a mesma classe. A classe vem da escolha da pessoa (Claro, Escuro ou Seguir o sistema), aplicada antes da primeira pintura por `public/tema.js` e, com o site aberto, por `lib/tema.ts`; os dois também ajustam o `theme-color`.

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `background` | `#F6EFE6` creme | `#1F1B18` carvão | Fundo da página |
| `foreground` | `#1F1B18` | `#F6EFE6` | Texto principal |
| `card` | `#FBF7F1` | `#2A2521` | Cartões e painéis |
| `primary` | `#C8481D` | `#F08A60` | Botões e ações principais |
| `primary-foreground` | `#FFFFFF` | `#1F1B18` | Texto sobre `primary` |
| `secondary` / `muted` | `#EFE4D6` | `#3A332D` | Fundos de apoio, pílulas de prato, hover |
| `muted-foreground` | `#6E6259` | `#B3A89C` | Texto secundário |
| `accent` | `#FBE7C2` | `#40331A` | Realce suave |
| `destructive` | `#B3261E` | `#F2867D` | Erro e exclusão |
| `border` | `#E8DDCF` | `#3A332D` | Linhas e bordas de cartão |
| `input` | `#8C7D70` | `#8C7D70` | Borda de campo (3:1 com o fundo) |
| `ring` | igual a `primary` | igual a `primary` | Contorno de foco |
| `brand` | `#E85D2F` | `#E85D2F` | Laranja brasa da marca: logo, ícones, gradientes, pino "Já fui" |
| `brand-text` | `#B23F18` | `#F08A60` | Texto na cor da marca (links, palavra em destaque) |
| `mustard` | `#F2B33D` | `#F2B33D` | Estrelas, top 3, "Quero ir". Só decorativo: sempre com texto ao lado |
| `sage` / `sage-text` | `#6B8F71` / `#4F7356` | `#6B8F71` / `#9DBFA2` | Notas dos pratos (`sage-text` para texto) |
| `nav` / `nav-foreground` | `#1F1B18` / `#F6EFE6` | `#F6EFE6` / `#1F1B18` | Barra inferior, chip e item ativos; inverte no escuro |

### Por que o botão não é `#E85D2F`

Texto branco sobre o laranja brasa do PRD dá contraste 3,48:1, abaixo dos 4,5:1 exigidos. O `primary` escurece o laranja para `#C8481D` (4,77:1 com branco). O laranja original segue como `brand`, em logo, ícones e áreas sem texto pequeno. Contrastes conferidos:

| Par | Contraste |
|---|---|
| `foreground` sobre `background` | 14,99:1 |
| `muted-foreground` sobre `background` | 5,18:1 |
| `muted-foreground` sobre `secondary` | 4,71:1 |
| `primary-foreground` sobre `primary` (claro) | 4,77:1 |
| `brand-text` sobre `background` | 5,09:1 |
| `sage-text` sobre `card` | 5,02:1 |
| `foreground` (carvão) sobre `brand` | 4,92:1 |
| `muted-foreground` sobre `background` (escuro) | 7,33:1 |
| `brand-text` sobre `background` (escuro) | 6,93:1 |
| `primary-foreground` sobre `primary` (escuro) | 6,93:1 |
| `input` sobre `background` | 3,48:1 (borda, mínimo 3:1) |

No cartão de visita, sobre `card`: "Ver mais" em `brand-text` 5,44:1 (claro) e 6,14:1 (escuro); ícone do restaurante em `brand` 3,26:1 e 4,36:1 (decorativo).

Contorno da sugestão de prato ativa (`ring`, igual a `primary`): sobre `secondary` 3,80:1 (claro) e 5,03:1 (escuro); sobre `card` 4,47:1 e 6,14:1 (mínimo 3:1).

Pares do `SeletorDeTema`: borda `primary` sobre `card` 4,47:1 (claro) e 6,14:1 (escuro); borda `input` sobre `card` 3,72:1 e 3,81:1 (mínimo 3:1).

Ao criar um par novo de cores, confira o contraste antes e acrescente nesta tabela.

## 2. Tipografia

- **Inter Variable** (`@fontsource-variable/inter`), servida pelo próprio site, sem chamar o Google Fonts.
- Uma família só, em quatro pesos: 400 (texto), 500 (rótulos), 600 (botões, nomes), 700 e 800 (títulos e logo).
- Escala: `text-sm` 14 px (apoio), `text-base` 16 px (corpo, mínimo para texto corrido), `text-xl` 20 px (título de seção), `text-3xl`/`text-4xl` 30–36 px (título da tela).
- Título da tela com uma palavra em destaque em itálico e `brand-text` ("O que vamos *provar hoje?*"), como na referência.
- Altura de linha 1,5 no corpo (`leading-relaxed` em textos longos); `tracking-tight` só em títulos.

## 3. Forma e espaço

- Raio base `--radius` de 20 px: `rounded-2xl` em cartões, `rounded-xl` em fotos dentro de cartões, `rounded-full` em botões, campos, chips e na barra inferior.
- Espaçamento em múltiplos de 4 px; respiro padrão de 20 px nas laterais do celular (`px-5`) e 24 px entre blocos (`gap-6`).
- Sombra só na barra inferior flutuante; o resto separa por cor de fundo e borda.

## 4. Componentes

| Componente | Arquivo | Notas |
|---|---|---|
| `Button` | `ui/button.tsx` | Variantes `default`, `secondary`, `outline`, `ghost`, `nav`; tamanhos `sm` (44 px), `default` (48 px), `lg` (56 px), `icon` (48 px). `asChild` para usar com `Link`. `disabled` fica a 50%; `aria-disabled` (carregando) mantém a opacidade, para o anel de foco e o texto continuarem legíveis, e em `outline`, `secondary` e `ghost` o texto passa a `muted-foreground` (4,71:1 ou mais; anel 3,8:1 ou mais, nos dois temas) |
| `Input` | `ui/input.tsx` | 48 px, pílula, `aria-invalid` pinta a borda de erro. Sempre com `<label>` |
| `Chip` | `ui/chip.tsx` | Filtro alternável com `aria-pressed`; selecionado usa `nav` |
| `Card` | `ui/card.tsx` | `asChild` para virar `article` ou `section` |
| `Avatar` | `ui/avatar.tsx` | Iniciais em círculo na cor escolhida pela pessoa (`cor` de 0 a 7, tabela abaixo); sem cor, escolhe uma das quatro primeiras pelo nome |
| `Field`, `FieldLabel`, `FieldDescription`, `FieldError` | `ui/field.tsx` | Rótulo visível, texto de ajuda e erro embaixo do campo, ligados ao campo por `aria-describedby` |
| `CampoTexto` | `ui/campo-texto.tsx` | `Input` com rótulo, ajuda, status anunciado e erro, já ligados ao campo |
| `Combobox` | `ui/combobox.tsx` | Campo com lista de sugestões navegável por teclado, sem saber de onde vêm as opções. Usado na busca de cidade (`lib/cidades.ts`) |
| `Select` | `ui/select.tsx` | `select` nativo com a forma do `Input`; o celular abre o seletor do sistema |
| `AlertDialog` | `ui/alert-dialog.tsx` | Confirmação sobre a tela (primitiva do Radix): foco preso, Esc cancela. Fundo `ink` a 60% |
| `MostrarMais` | `ui/mostrar-mais.tsx` | Carrega a próxima página, com estado de carregando e erro no fim da lista; ao chegar a última, leva o foco ao primeiro item novo se a pessoa ainda estava no botão. Com `automatico`, também carrega quando o fim da lista se aproxima, menos depois de um erro ou com o foco de teclado no botão; a falha de uma carga automática não rola a página |
| `Alert` | `ui/alert.tsx` | Aviso em cartão: `default`, `destructive` (erro) e `success`; o papel (`alert` ou `status`) é dado por quem usa |
| `Skeleton` | `ui/skeleton.tsx` | Bloco pulsante em `secondary` para o estado de carregando; parado com movimento reduzido |
| `Stars` | `ui/stars.tsx` | Estrelas em mostarda com o número ao lado e texto para leitor de tela; `semNumero` esconde o número quando a nota já aparece ao lado |
| `CartaoDeVisita` | `ui/cartao-de-visita.tsx` | Uma visita: pessoa, tempo relativo (`lib/tempo.ts`), estrelas, comentário e pratos com nota. No feed, uma linha própria com o restaurante (ícone de talheres) leva a `/r/:id`; o nome do cartão junta pessoa e restaurante |
| `TextoLongo` | `ui/texto-longo.tsx` | Comentário cortado em 6 linhas, com "Ver mais" e "Ver menos" (44 px, `aria-expanded`, nome com o autor). O botão só aparece quando há corte, também depois de mudar a largura. Aberto, continua assim até a pessoa sair da conta ou recarregar o site |
| `LinkDePessoa` | `ui/link-de-pessoa.tsx` | Nome que leva a `/u/:username`; sem conta, vira "Conta apagada" sem link |
| `Voltar` | `ui/voltar.tsx` | Volta à tela anterior; em um link direto, leva ao destino `padrao` |
| `AvisoFixo` | `ui/aviso-fixo.tsx` | Aviso de sucesso preso no topo, em uma região `status` sempre presente |
| `ErroDoBloco` | `ui/erro-do-bloco.tsx` | Erro de um trecho da tela, com "Tentar de novo". Durante a nova tentativa o bloco fica no lugar e o botão mostra o ícone girando e "Tentando de novo…" (`aria-disabled`); só sai quando a resposta chega. Se o foco estava no botão quando o bloco sai, vai para o título da seção (nas avaliações de um prato, para "Avaliar este prato") |
| `Esqueletos` | `ui/esqueletos.tsx` | Três `Skeleton` com o texto anunciado para leitor de tela |
| `Spinner` | `ui/spinner.tsx` | Ícone girando que só aparece depois de 300 ms; reserva o espaço, ou mantém o ícone original (`antes`) até lá. Parado, mas visível, com movimento reduzido |
| `CarregandoTela` | `ui/carregando-tela.tsx` | `Spinner` com "Carregando…", para tela sem esqueleto |
| `BotaoTentarDeNovo` | `ui/botao-tentar-de-novo.tsx` | "Tentar de novo" com o estado "Tentando de novo…", sem segundo pedido; se sair com o foco, leva-o a `destinoRef` |
| `EsperaLonga` | `layout/EsperaLonga.tsx` | Depois de 5 segundos de espera, "Estamos acordando a cozinha. Pode levar um minutinho.", fixo no topo, centralizado no conteúdo (com ou sem menu lateral), sem empurrar o conteúdo, numa região que fica sempre na página e é anunciada uma vez. Quem espera se registra com `useEspera` (`lib/espera.ts`): conferência, esqueletos, spinner de tela e "Tentando de novo…" |
| `EstruturaNeutra` | `layout/EstruturaNeutra.tsx` | Logo e blocos cinza para quem ainda não tem sessão conferida. A mesma estrutura está escrita no `index.html`, para enquanto o site baixa; `public/estrutura.js` escolhe a variante e, sem JavaScript, ela fica escondida |
| `BrandMark`, `Logo` | `brand/` | Marcador mordido (máscara com `useId`) e logo com o nome |
| `GoogleLogo` | `brand/` | "G" do Google no botão "Continuar com Google". Única exceção à regra de não usar hexadecimal em componente: as cores são as da marca Google, que não podem mudar |
| `AppShell`, `BottomNav`, `SideNav` | `layout/` | Casca com navegação do celular e do computador |
| `SeletorDeTema` | `layout/SeletorDeTema.tsx` | Seção "Aparência": `fieldset` com três radios em pílulas de 48 px, ícone Lucide e `Check` na escolhida (não depende só da cor). Em `/perfil`, só aparece quando o perfil chega; até lá, um esqueleto do mesmo formato, para nada tocável mudar de lugar |

Abaixo de 1024 px o `html` reserva, com `scroll-padding-bottom` (`index.css`), a altura da barra inferior, a área segura e o anel de foco, para o campo focado nunca ficar escondido. O link do logo no cabeçalho do celular tem 44 px de altura, com margem negativa para não empurrar o conteúdo. Uma tela com botão principal fixo embaixo (nova visita) sai sem a barra de navegação (`AppShell semBarraInferior`) e marca o bloco com `data-acao-fixa`, que ajusta essa reserva; a partir de 1024 px o botão volta ao fim do formulário, à direita. A partir de 1024 px a reserva é de 8 px em cima e embaixo, para o anel de foco não ser cortado pela borda da janela. Um aviso fixo no topo leva `data-aviso-fixo`, que reserva espaço em cima em qualquer largura.

Para um componente novo, primeiro veja se o [catálogo do shadcn/ui](https://ui.shadcn.com/docs/components) tem um equivalente e adapte o código dele aos tokens daqui (o `npx shadcn add` pode ser usado; o `components.json` já aponta para as pastas certas). Componentes com comportamento complexo (diálogo, folha inferior, menu, abas) usam as primitivas do Radix para herdar teclado e ARIA.

### Cores do avatar

A API guarda a cor do avatar como um número de 0 a 7 (`avatarColor`). Cada número usa um par de tokens já existente, em `ui/avatar-cores.ts`:

| Número | Nome | Fundo / texto | Contraste das iniciais (claro / escuro) |
|---|---|---|---|
| 0 | Brasa | `brand` / `ink` | 4,92:1 / 4,92:1 |
| 1 | Mostarda | `mustard` / `ink` | 9,19:1 / 9,19:1 |
| 2 | Sálvia | `sage` / `ink` | 4,72:1 / 4,72:1 |
| 3 | Baunilha | `accent` / `accent-foreground`, com borda `input` | 14,09:1 / 10,79:1 |
| 4 | Terracota | `primary` / `primary-foreground` | 4,77:1 / 6,93:1 |
| 5 | Carvão | `ink` / `cream`, com borda `input` no escuro | 14,99:1 / 14,99:1 |
| 6 | Areia | `secondary` / `secondary-foreground`, com borda `input` | 13,63:1 / 10,88:1 |
| 7 | Oliva | `sage-text` / `primary-foreground` | 5,36:1 / 8,47:1 |

As cores 3, 5 e 6 ficam muito perto do fundo da página; a borda `input` (3,48:1 a 4,30:1) marca o círculo. O nome da cor é o rótulo da opção no seletor, para leitor de tela.

Pares novos usados nos avisos: `sage-text` sobre `card` 5,02:1 (claro) e 7,51:1 (escuro); `destructive` sobre `card` 6,12:1 (claro e escuro).

## 5. Ícones e imagens

- Só Lucide, traço padrão, 20 px em botões e 24 px na navegação. Nada de emoji como ícone.
- Ícone decorativo com `aria-hidden`; botão só com ícone com rótulo em `sr-only` ou `aria-label`.
- Fotos com proporção reservada (`aspect-*`) e `loading="lazy"` fora da primeira dobra.

## 6. Movimento

- 150 a 300 ms, `transition-colors`, `opacity` ou `transform`; nada de animar largura ou altura.
- `prefers-reduced-motion` reduz tudo a quase zero e roda cada animação uma vez só (regra global em `src/index.css`); spinner e esqueleto ficam parados.

## 7. Layout responsivo

| Faixa | Layout |
|---|---|
| Até 1023 px | Uma coluna, barra inferior flutuante, conteúdo com `pb-32` para não ficar sob a barra |
| 1024 px (`lg`) | Menu lateral de 256 px e conteúdo central até 576 px |
| 1280 px (`xl`) | Igual a 1024 px; a coluna de destaques volta junto com o ranking |
