# Design system

Base visual do Tastebook web, no desenho Liquid Glass aprovado em 24/12/2026: campo de cor no topo, vidro só no que flutua e superfícies opacas no resto. Tokens em `src/index.css`, componentes no padrão [shadcn/ui](https://ui.shadcn.com) em `src/components/ui/`, ícones [Lucide](https://lucide.dev). A experiência e os requisitos de acessibilidade estão em [docs/produto/prd.md](../produto/prd.md).

## 1. Tokens de cor

Os componentes usam só os nomes semânticos (`bg-primary`, `text-muted-foreground`), nunca um hexadecimal. O tema claro é o padrão. O escuro troca os valores das mesmas variáveis quando o `<html>` tem a classe `dark`, e o prefixo `dark:` segue a mesma classe. A classe vem da escolha da pessoa (Claro, Escuro ou Seguir o sistema), aplicada antes da primeira pintura por `public/tema.js` e, com o site aberto, por `lib/tema.ts`; os dois também ajustam o `theme-color`.

O `theme-color` (barra do sistema no celular) é a cor do `campo`: `#C8481D` no claro e `#8F3414` no escuro, também no manifesto do PWA (`background_color` continua creme). Em Meu perfil e no perfil de outra pessoa o topo usa a cor do avatar e a barra do sistema continua na cor do campo; a diferença é aceita.

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `background` | `#F6EFE6` creme | `#1F1B18` carvão | Fundo da página |
| `foreground` | `#1F1B18` | `#F6EFE6` | Texto principal |
| `card` | `#FBF7F1` | `#2A2521` | Cartões, listas agrupadas e campos |
| `primary` | `#C8481D` | `#F08A60` | Botões e ações principais |
| `primary-foreground` | `#FFFFFF` | `#1F1B18` | Texto sobre `primary` |
| `secondary` / `muted` | `#EFE4D6` | `#3A332D` | Fundos de apoio, hover, esqueleto |
| `muted-foreground` | `#6E6259` | `#B3A89C` | Texto secundário |
| `accent` | `#FBE7C2` | `#40331A` | Realce suave |
| `destructive` | `#B3261E` | `#F2867D` | Erro e exclusão |
| `border` | `#E8DDCF` | `#3A332D` | Separadores das listas agrupadas |
| `input` | `#8C7D70` | `#8C7D70` | Borda de campo (3:1 com o fundo) |
| `ring` | igual a `primary` | igual a `primary` | Contorno de foco |
| `brand` | `#E85D2F` | `#E85D2F` | Laranja brasa da marca: logo, ícones, gradientes, pino "Já fui" |
| `brand-text` | `#B23F18` | `#F08A60` | Texto e ícones na cor da marca (links, `Check` da escolha) |
| `mustard` | `#F2B33D` | `#F2B33D` | Estrelas, top 3, "Quero ir". Só decorativo: sempre com texto ao lado |
| `sage` / `sage-text` | `#6B8F71` / `#4F7356` | `#6B8F71` / `#9DBFA2` | Notas dos pratos (`sage-text` para texto) |
| `dica` | `#6E6259` | `#B3A89C` | Exemplo (`placeholder`) e ícones dentro de um campo opaco; o vidro não o redefine |
| `campo` / `campo-texto` | `#C8481D` / `#FFFFFF` | `#8F3414` / `#FFFFFF` | Topo colorido das telas e fundo do Entrar |
| `forma` | `#B23F18` | `#A63D18` | Marcador grande sobre o campo, decorativo |
| `solido` / `solido-texto` | `#FBF7F1` / `#1F1B18` | `#F6EFE6` / `#1F1B18` | Botão principal sobre o campo colorido |
| `selecionado` | `#1F1B18` a 11% | `#F6EFE6` a 10% | Aba e item de menu atuais, opção ativa sobre vidro |
| `topo` / `topo-forma` / `topo-texto` | `campo` / `forma` / `campo-texto` | idem | Cores do `TopoColorido`; em Meu perfil vêm da cor do avatar |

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

Na visita, sobre `card`: "Ver mais", o ícone do restaurante e o `Check` do seletor de tema em `brand-text`, 5,44:1 (claro) e 6,14:1 (escuro).

Contorno da sugestão de prato ativa (`ring`, igual a `primary`): sobre `secondary` 3,80:1 (claro) e 5,03:1 (escuro); sobre `card` 4,47:1 e 6,14:1 (mínimo 3:1).

Sobre o campo colorido: branco sobre `campo` 4,77:1 (claro) e 7,87:1 (escuro); sobre `forma` 5,81:1 e 6,36:1. `solido-texto` sobre `solido` 16,02:1 e 14,99:1.

Ao criar um par novo de cores, confira o contraste antes e acrescente nesta tabela.

### Vidro

O vidro existe só na camada que flutua: barra inferior, menu lateral, "Voltar" do celular, busca do Início sobre a cor, folhas do Entrar e do Cadastro, `AvisoFixo`, `EsperaLonga`, lista do `Combobox`, lista do `Select` e `AlertDialog`. Cartões, listas, campos e fundos são opacos. Nunca vidro sobre vidro.

Uma lista de vidro dentro de outro vidro (as cidades dentro da folha do Cadastro) fica opaca.

Há um utilitário, `vidro`, com os modificadores `vidro-medio` e `vidro-denso`, e um à parte para a busca sobre a cor, `vidro-sobre-cor`. O desfoque é de 16 px e não é animado.

| Classe | Onde | Claro | Escuro | Saturação |
|---|---|---|---|---|
| `vidro` | Barra inferior | `#FBF7F1` a 62% | `#2A2521` a 77% | 150% |
| `vidro vidro-medio` | Menu lateral, "Voltar" | `#FBF7F1` a 80% | `#2A2521` a 72% | 115% |
| `vidro vidro-denso` | Folhas (Entrar e Cadastro), diálogos, avisos, listas | `#FBF7F1` a 88% | `#2A2521` a 82% | 115% |
| `vidro-sobre-cor` | Busca do Início | `#1F1B18` a 34%, texto branco | idem | 115% |

Todas têm brilho interno; as três primeiras têm também `shadow-flutuante`.

A superfície é opaca por padrão e o desfoque entra por `@supports`, então um navegador sem `backdrop-filter` recebe a versão opaca. `prefers-reduced-transparency` e `prefers-contrast: more` também recebem a opaca; com contraste alto há ainda borda na cor do texto.

Sobre vidro o texto é sempre `foreground`: o `vidro` redefine `muted-foreground`, `brand-text` e `sage-text` para ele. Por isso fundo e borda não usam esses três: o que precisa do verde dentro e fora do vidro (a cor Oliva do avatar e o `Alert` de sucesso) usa `oliva`, que tem o valor de `sage-text` e o vidro não troca. Contraste do `foreground` com o pior fundo possível atrás (preto no claro, branco no escuro):

| Vidro | Claro | Escuro |
|---|---|---|
| Barra | 6,03:1 | 6,26:1 |
| Médio | 10,00:1 | 5,30:1 |
| Denso | 12,20:1 | 7,42:1 |

Busca, branco sobre o vidro em cima do campo: 7,62:1 (claro) e 10,69:1 (escuro).

`destructive` escrito direto sobre vidro só existe nas folhas do Entrar e do Cadastro, que ficam sobre o campo: 5,14:1 ou mais (claro) e 5,43:1 ou mais (escuro). Em outro fundo ele não passa no escuro; um erro em outro vidro vai num `Alert`, que é opaco.

Foco sobre o que flutua: nas abas da barra e no "Voltar" o contorno é por dentro, na cor do texto; no botão "Nova visita", por dentro, em `primary-foreground`. No menu lateral é o `ring`: 3,32:1 ou mais (claro) e 5,04:1 ou mais (escuro). Sobre o campo colorido o `ring` passa a ser `topo-texto`.

## 2. Tipografia

- **Inter Variable** (`@fontsource-variable/inter`), servida pelo próprio site, sem chamar o Google Fonts.
- Uma família só, em quatro pesos: 400 (texto), 500 (rótulos), 600 (botões, nomes), 700 e 800 (títulos, notas e logo).
- Escala: 14 px (apoio), 16 px (corpo, mínimo para texto corrido), 22 px (título de seção), 36–60 px (título da tela, peso 800, `tracking` -0,035em, altura de linha 1 a 1,05). Na página do restaurante a nota geral vai de 88 a 168 px; nas telas cheias o título vai de 52 a 88 px.
- Títulos grandes são limitados também pela largura da tela (`min(rem, vw)`), para uma palavra longa não quebrar ao meio com o texto ampliado. Nas telas cheias, em Restaurantes e nos formulários da equipe e no perfil, o teto também acompanha o espaço do título (`cqw` ou a largura que sobra ao lado do menu).
- Títulos em uma cor só, sem palavra em itálico.
- Altura de linha 1,5 no corpo; o corte de comentário em 6 linhas depende dela. `tracking` apertado só em títulos e notas.
- Notas com algarismos tabulares onde ficam em coluna.

## 3. Forma e espaço

- Raio base `--radius` de 20 px: `rounded-lg` (16 px) em campos, `rounded-2xl` (28 px) em cartões e listas agrupadas, `rounded-full` em botões, chips e na barra. Menu lateral 32 px; folhas do Entrar e do Cadastro 36 px no celular e 40 px no computador.
- Espaçamento em múltiplos de 4 px; 20 px nas laterais do celular e 28 a 32 px entre blocos.
- As margens laterais do celular usam `--margem` (`min(1.25rem, 6.25vw)`, 20 px no texto normal), e avatares, ícones de botão e colunas estreitas também têm teto em `vw`. Assim, com o texto ampliado, quem cresce é o texto, não o respiro em volta dele.
- Sombra só no que flutua: `shadow-flutuante` no vidro e `shadow-acao` nos botões laranja flutuantes ("Nova visita" na barra e "Publicar visita" no celular). O resto se separa por cor de fundo; cartões não têm borda, só com contraste alto.
- Itens de uma lista ficam num cartão só, com separador, no lugar de um cartão por item.

### Topo colorido

`TopoColorido` (`layout/`) é o campo de cor do topo, com o marcador mordido grande e cortado por trás (`aria-hidden`). Ele sangra até as bordas, passa por baixo do cabeçalho do celular (que muda para a cor do texto do topo) e do menu lateral, e por baixo da área segura; o conteúdo não. Com `comVoltar`, o cabeçalho mostra só o marcador, à direita, como link para o início.

Buscar, Restaurantes da equipe e os formulários de restaurante usam o campo, com o título e, nas listas, o campo de busca opaco em cápsula. Em Meu perfil e no perfil de outra pessoa o topo usa a cor de avatar da pessoa (`data-tom` de 0 a 7; sem cor, a mesma que o `Avatar` tira do nome) e `neutro` enquanto o perfil carrega. No escuro o fundo é uma versão fechada do mesmo matiz, com texto claro.

A estrutura inicial, a espera da conferência e a tela pronta têm o bloco colorido na mesma altura, pelas utilidades `topo-*` (`index.css`); ao mudar o topo de uma tela, atualize a utilidade dela. Elas valem para conteúdo de tamanho comum: nome longo, perfil sem cidade e nova visita com restaurante escolhido ou rascunho recuperado mudam a altura quando o dado chega.

| Nº | Cor | Claro: fundo, forma, texto | Contraste (fundo / forma) | Escuro: fundo, forma, texto | Contraste (fundo / forma) |
|---|---|---|---|---|---|
| 0 | Brasa | `#E85D2F` `#F08A60` `#1F1B18` | 4,92 / 6,93 | `#7A3A14` `#8C4518` `#F6EFE6` | 7,54 / 6,18 |
| 1 | Mostarda | `#F2B33D` `#E2A02C` `#1F1B18` | 9,19 / 7,57 | `#584521` `#6B5426` `#F6EFE6` | 8,04 / 6,30 |
| 2 | Sálvia | `#6B8F71` `#7FA385` `#1F1B18` | 4,72 / 6,09 | `#33473A` `#3F5847` `#F6EFE6` | 8,75 / 6,82 |
| 3 | Baunilha | `#FBE7C2` `#F2B33D` `#1F1B18` | 14,09 / 9,19 | `#40331A` `#584521` `#F6EFE6` | 10,79 / 8,04 |
| 4 | Terracota | `#C8481D` `#B23F18` `#FFFFFF` | 4,77 / 5,81 | `#8F3414` `#A63D18` `#FFFFFF` | 7,87 / 6,36 |
| 5 | Carvão | `#1F1B18` `#3A332D` `#F6EFE6` | 14,99 / 10,88 | `#2A2521` `#3A332D` `#F6EFE6` | 13,29 / 10,88 |
| 6 | Areia | `#EFE4D6` `#E0CFBA` `#1F1B18` | 13,63 / 11,24 | `#4A4035` `#5A4E41` `#F6EFE6` | 8,87 / 7,08 |
| 7 | Oliva | `#4F7356` `#43634A` `#FFFFFF` | 5,36 / 6,73 | `#2C4031` `#38503E` `#F6EFE6` | 9,77 / 7,72 |

## 4. Componentes

| Componente | Arquivo | Notas |
|---|---|---|
| `Button` | `ui/button.tsx` | Em cápsula, uma ação principal por tela. Variantes `default`, `secondary`, `outline`, `ghost`; sobre o campo colorido, `solido`, `contornoNoTopo`, `topo` (cores do topo invertidas) e `ghostNoTopo`; `livre` não traz cor. Alturas mínimas `sm` (44 px), `default` (48 px), `lg` (56 px) e `icon` (48 px fixo); um texto longo quebra a linha e o botão cresce. `asChild` para usar com `Link`. `disabled` fica a 50%; `aria-disabled` (carregando) mantém a opacidade, para o anel de foco e o texto continuarem legíveis, e em `outline`, `secondary` e `ghost` o texto passa a `muted-foreground` (4,71:1 ou mais; anel 3,8:1 ou mais, nos dois temas) |
| `Input` | `ui/input.tsx` | 48 px (54 px em cápsula nas buscas sobre o campo), raio de 16 px, `aria-invalid` pinta a borda de erro. Sempre com `<label>` |
| `Chip` | `ui/chip.tsx` | Filtro alternável com `aria-pressed`, sem borda (com borda em contraste alto): selecionado é `foreground` com texto `background`, os outros são `secondary` |
| `Card` | `ui/card.tsx` | Superfície opaca sem borda (com borda em contraste alto); `asChild` para virar `article` ou `section` |
| `ListaAgrupada` | `ui/lista-agrupada.tsx` | `ul` dentro de um cartão só, com separador entre os itens |
| `Pontilhado` | `ui/pontilhado.tsx` | Pontos entre o nome do prato e a nota, como num cardápio (`aria-hidden`). Num nome de várias linhas, os pontos e a nota ficam na última |
| `TopoColorido` | `layout/TopoColorido.tsx` | Campo de cor do topo da tela (seção 3) |
| `Avatar` | `ui/avatar.tsx` | Iniciais em círculo na cor escolhida pela pessoa (`cor` de 0 a 7, tabela abaixo); sem cor, escolhe uma das quatro primeiras pelo nome |
| `Field`, `FieldLabel`, `FieldDescription`, `FieldError` | `ui/field.tsx` | Rótulo visível, texto de ajuda e erro embaixo do campo, ligados ao campo por `aria-describedby` |
| `CampoTexto` | `ui/campo-texto.tsx` | `Input` com rótulo, ajuda, status anunciado e erro, já ligados ao campo |
| `Combobox` | `ui/combobox.tsx` | Campo com lista de sugestões navegável por teclado, sem saber de onde vêm as opções. Usado na busca de cidade (`lib/cidades.ts`) |
| `Select` | `ui/select.tsx` | Campo com a forma e o recuo do `Input` (texto a 16 px da borda, como o `Input`), com "Escolha" e "Carregando…" em `dica` quando não há valor. Lista de vidro denso (`vidro vidro-denso`), rounded-2xl, a 8 px do campo e da mesma largura. Opções de 44 px em rounded-xl, com texto a 12 px da borda do item (`pl-3`), alinhado ao texto do campo; realce `selecionado` e um `Check` na escolhida. Barra de rolagem fina e nativa (`scrollbar-width: thin`), porque o Radix esconde a padrão; no celular fica a do sistema. Primitiva Radix: navegação por teclado, letra para busca e Esc que devolve o foco. Abre para cima se faltar espaço e nunca passa da barra inferior (margem de 104 px abaixo de 1024 px). Usado no tipo de comida do formulário de restaurante |
| `AlertDialog` | `ui/alert-dialog.tsx` | Confirmação sobre a tela (primitiva do Radix): foco preso, Esc cancela. Fundo `ink` a 60% |
| `MostrarMais` | `ui/mostrar-mais.tsx` | Carrega a próxima página, com estado de carregando e erro no fim da lista; ao chegar a última, leva o foco ao primeiro item novo se a pessoa ainda estava no botão. Com `automatico`, também carrega quando o fim da lista se aproxima, menos depois de um erro ou com o foco de teclado no botão; a falha de uma carga automática não rola a página |
| `Alert` | `ui/alert.tsx` | Aviso em cartão: `default`, `destructive` (erro), `success` e `flutuante` (sucesso sobre vidro); o papel (`alert` ou `status`) é dado por quem usa |
| `Skeleton` | `ui/skeleton.tsx` | Bloco pulsante em `secondary` para o estado de carregando; parado com movimento reduzido |
| `Stars` | `ui/stars.tsx` | Estrelas em mostarda com o número ao lado e texto para leitor de tela; `semNumero` esconde o número quando a nota já aparece ao lado; `naCorDoTexto` para o campo colorido |
| `CartaoDeVisita` | `ui/cartao-de-visita.tsx` | Uma visita, como item de lista agrupada: pessoa, tempo relativo (`lib/tempo.ts`), estrelas (ao lado da pessoa quando o cartão tem 17rem ou mais; senão, numa linha própria), comentário e pratos com nota em formato de cardápio. No feed, uma linha própria com o restaurante (ícone de talheres) leva a `/r/:id`; o nome do cartão junta pessoa e restaurante |
| `TextoLongo` | `ui/texto-longo.tsx` | Comentário cortado em 6 linhas, com "Ver mais" e "Ver menos" (44 px, `aria-expanded`, nome com o autor). O botão só aparece quando há corte, também depois de mudar a largura. Aberto, continua assim até a pessoa sair da conta ou recarregar o site |
| `LinkDePessoa` | `ui/link-de-pessoa.tsx` | Nome que leva a `/u/:username`; sem conta, vira "Conta apagada" sem link |
| `Voltar` | `ui/voltar.tsx` | Volta à tela anterior; em um link direto, leva ao destino `padrao`. No celular é um botão redondo de vidro, de 48 px, fixo no canto, só com a seta (o nome continua "Voltar"); no computador tem o texto. Marca `data-voltar-fixo`, que reserva o espaço dele na rolagem e põe os avisos do topo ao lado dele |
| `AvisoFixo` | `ui/aviso-fixo.tsx` | Aviso de sucesso de vidro, flutuando no topo sem empurrar o conteúdo, numa região `status` sempre presente. No celular fica na linha do cabeçalho: com "Voltar", entre ele e o marcador; sem "Voltar", à direita do logo, a pelo menos 8 px dele. A partir de 1024 px, no canto superior direito. Com a página no topo, não cobre título nem ação; com a página rolada, passa por cima do conteúdo. Quebra em duas linhas se precisar e, quando não sobram 7,5rem na linha do cabeçalho (texto ampliado), desce para uma linha própria, onde pode cobrir o título |
| `ErroDoBloco` | `ui/erro-do-bloco.tsx` | Erro de um trecho da tela, com "Tentar de novo". Durante a nova tentativa o bloco fica no lugar e o botão mostra o ícone girando e "Tentando de novo…" (`aria-disabled`); só sai quando a resposta chega. Se o foco estava no botão quando o bloco sai, vai para o título da seção (nas avaliações de um prato, para "Avaliar este prato") |
| `Esqueletos` | `ui/esqueletos.tsx` | Três `Skeleton` com o texto anunciado para leitor de tela; com `agrupado`, três linhas num cartão só, para listas |
| `Spinner` | `ui/spinner.tsx` | Ícone girando que só aparece depois de 300 ms; reserva o espaço, ou mantém o ícone original (`antes`) até lá. Parado, mas visível, com movimento reduzido |
| `CarregandoTela` | `ui/carregando-tela.tsx` | `Spinner` com "Carregando…", para tela sem esqueleto |
| `BotaoTentarDeNovo` | `ui/botao-tentar-de-novo.tsx` | "Tentar de novo" com o estado "Tentando de novo…", sem segundo pedido; se sair com o foco, leva-o a `destinoRef` |
| `EsperaLonga` | `layout/EsperaLonga.tsx` | Depois de 5 segundos de espera, "Estamos acordando a cozinha. Pode levar um minutinho.", fixo no topo, centralizado no conteúdo (com ou sem menu lateral), sem empurrar o conteúdo, numa região que fica sempre na página e é anunciada uma vez. Quem espera se registra com `useEspera` (`lib/espera.ts`): conferência, esqueletos, spinner de tela e "Tentando de novo…" |
| `EstruturaNeutra` | `layout/EstruturaNeutra.tsx` | Logo, topo colorido ou folha de vidro e blocos claros, no formato da tela, para quem ainda não tem sessão conferida. Nas rotas com "Voltar", o logo já fica à direita. A mesma estrutura está escrita no `index.html`, para enquanto o site baixa; `public/estrutura.js` escolhe a variante e, sem JavaScript, ela fica escondida |
| `BrandMark`, `Logo` | `brand/` | Marcador mordido (máscara com `useId`) e logo com o nome |
| `GoogleLogo` | `brand/` | "G" do Google no botão "Continuar com Google". Única exceção à regra de não usar hexadecimal em componente: as cores são as da marca Google, que não podem mudar |
| `AppShell`, `BottomNav`, `SideNav` | `layout/` | Casca com navegação. No celular, cápsula de vidro com Início, Mapa, Ranking e Perfil (rótulo sempre visível, 12 px, `aria-current`) e, a 8 px, "Nova visita" num círculo de 64 px. No computador, menu lateral de vidro flutuando a 16 px das bordas. "Pular para o conteúdo" aparece, com o foco, numa pílula `card` com texto e contorno `foreground`, visível sobre o campo de qualquer cor e sobre o fundo |
| `SimpleShell` | `layout/SimpleShell.tsx` | Telas sem navegação (Entrar e Cadastro): campo colorido com a folha de vidro, de 440 px no computador; `larga` (Cadastro), 560 px. Enquanto o Cadastro confere o perfil, a folha já tem a altura do formulário (`folha-reservada`) |
| `TelaCheia` | `layout/TelaCheia.tsx` | Campo colorido na tela toda, com título grande, uma frase e as ações: "Em breve", "Página não encontrada", restaurante ou perfil não encontrado e erro ao abrir perfil. Dentro da casca, no celular, termina 104 px antes do fim, para a barra ficar sobre o creme; fora dela, é o próprio `main` (`semCasca`) |
| `SeletorDeTema` | `layout/SeletorDeTema.tsx` | Seção "Aparência": `fieldset` com três radios em linhas de 56 px num cartão só, ícone Lucide e `Check` na escolhida (não depende só da cor). Em `/perfil`, só aparece quando o perfil chega; até lá, um esqueleto do mesmo formato, para nada tocável mudar de lugar |

Abaixo de 1024 px o `html` reserva, com `scroll-padding-bottom` (`index.css`), a altura da barra inferior, a área segura e o anel de foco, para o campo focado nunca ficar escondido; com o "Voltar" flutuante, reserva também em cima. O link do logo no cabeçalho do celular tem 44 px de altura, com margem negativa para não empurrar o conteúdo. Uma tela com botão principal fixo embaixo (nova visita) sai sem a barra de navegação (`AppShell semBarraInferior`) e marca o bloco com `data-acao-fixa`, que ajusta essa reserva; o botão flutua sobre um esmaecido do fundo e, a partir de 1024 px, volta ao fim do formulário, à direita. A partir de 1024 px a reserva é de 8 px em cima e embaixo, para o anel de foco não ser cortado pela borda da janela. Um aviso fixo no topo leva `data-aviso-fixo`, que reserva espaço em cima em qualquer largura.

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
| 7 | Oliva | `oliva` / `primary-foreground` | 5,36:1 / 8,47:1 |

As cores 3, 5 e 6 ficam muito perto do fundo da página; a borda `input` (3,48:1 a 4,30:1) marca o círculo. O nome da cor é o rótulo da opção no seletor, para leitor de tela.

Pares novos usados nos avisos: `sage-text` sobre `card` 5,02:1 (claro) e 7,51:1 (escuro); `destructive` sobre `card` 6,12:1 (claro e escuro).

## 5. Ícones e imagens

- Só Lucide, 20 px em botões e 24 px na barra; na navegação, a aba atual tem traço mais grosso. Nada de emoji como ícone.
- Ícone decorativo com `aria-hidden`; botão só com ícone com rótulo em `sr-only` ou `aria-label`.
- Fotos com proporção reservada (`aspect-*`) e `loading="lazy"` fora da primeira dobra.

## 6. Movimento

- 150 a 300 ms, `transition-colors`, `opacity` ou `transform`; nada de animar largura, altura ou desfoque.
- `prefers-reduced-motion` reduz tudo a quase zero e roda cada animação uma vez só (regra global em `src/index.css`); spinner e esqueleto ficam parados.

## 7. Layout responsivo

| Faixa | Layout |
|---|---|
| Até 1023 px | Uma coluna, barra inferior flutuante, conteúdo com `pb-32` para não ficar sob a barra |
| 1024 px (`lg`) | Menu lateral flutuante de 240 px; topo colorido de ponta a ponta; conteúdo central até 720 px no Início, no Buscar e na lista da Equipe, e 640 px em Nova visita, Meu perfil e formulários de restaurante |
| 1280 px (`xl`) | Restaurante em duas colunas (até 1040 px), com a nota grande ao lado do nome, quando o conteúdo tem 52rem ou mais (variante `lado`); com o texto ampliado, fica em uma coluna. A coluna de destaques do Início volta junto com o ranking |

De 320 px em diante não há rolagem horizontal, nem com o texto a 200%.
