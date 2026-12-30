# Tastebook web: PRD do front

| Campo | Valor |
|---|---|
| Produto | Tastebook web, o site instalável (PWA) da rede social de restaurantes visitados |
| Versão do documento | 1.0 |
| Data | 7 de dezembro de 2026 |
| Status | Em uso no MVP |
| Fonte das regras de negócio | [PRD do produto, no repositório da API](https://github.com/rafelms/tastebook/blob/main/docs/produto/prd.md) |

Este documento trata só da experiência no front: telas, navegação, layout, estados, acessibilidade e identidade visual aplicada. O que o produto faz, as regras de negócio e os dados ficam no PRD do produto, que manda quando os dois parecerem discordar. Discordância é pergunta ao humano, não correção por conta própria.

## 1. Princípios de experiência

1. **Celular primeiro.** Cada tela nasce para uma mão só, com o polegar alcançando as ações principais. O computador ganha mais colunas, não outra lógica.
2. **Registrar em menos de 1 minuto.** "Nova visita" está a um toque de qualquer tela.
3. **Simples e calmo.** Um campo de cor no topo, o resto em fundo neutro, uma ação principal por tela, texto curto. Vidro só no que flutua. Nada compete com as fotos dos pratos.
4. **Acessível por padrão.** Contraste AA, alvos de toque de 44 px, teclado no computador, leitor de tela com rótulos de verdade. Não é etapa final, é critério de pronto.
5. **Português do Brasil, segunda pessoa.** "Conte onde você comeu", decimais com vírgula (9,5), tempo relativo ("há 2 h").

## 2. Referências visuais

| Referência | O que se aproveita |
|---|---|
| [Roamly, Behance](https://www.behance.net/gallery/258940911/Roamly-AI-Travel-Planner-Mobile-App-UI-UX-Design) | Saudação grande com palavra em destaque em itálico, busca em pílula, dois cartões de ação lado a lado, chips de filtro, cartões arredondados, barra de navegação inferior flutuante e escura com o item ativo virando pílula com rótulo, painéis em folha inferior |
| Protótipo mobile e desktop do produto (nome antigo "Garfada", descartado) | Conteúdo das telas: feed, nova visita, mapa, restaurante, ranking, perfil, coluna lateral no computador |
| Paleta Brasa Moderna (PRD do produto, seção 10) | Cores da marca, ajustadas para contraste AA conforme [design-system.md](../design/design-system.md) |

O nome, as cores e o tom são do Tastebook; da referência vem só a estrutura. O visual atual é o desenho Liquid Glass, aprovado em 24/12/2026 e detalhado no design system.

## 3. Identidade aplicada

- **Logo:** marcador de página (bookmark) com uma mordida no canto superior direito, mais o nome `tastebook` em minúsculas. É provisório e pode mudar depois do MVP. Componentes `BrandMark` e `Logo` em `src/components/brand/`.
- **Ícone do app:** quadrado arredondado laranja brasa com o marcador creme mordido (`public/favicon.svg` e os PNG do PWA).
- **Fonte:** Inter (variável, servida pelo próprio site). É o equivalente aberto da SF Pro usada na referência, que não pode ser distribuída na web. **Diverge do PRD do produto** (Baloo 2 e Nunito Sans): escolha do humano para o MVP, em 07/12/2026.
- **Cores, raios, espaçamento e componentes:** [docs/design/design-system.md](../design/design-system.md).

## 4. Navegação

| Contexto | Padrão |
|---|---|
| Celular (até 1023 px) | Logo no topo; nas telas com "Voltar", só o marcador, à direita. Barra inferior flutuante de vidro com Início, Mapa, Ranking e Perfil, todos com rótulo, e "Nova visita" num botão redondo laranja à direita. A aba atual é destacada |
| Computador (1024 px ou mais) | Menu lateral de vidro à esquerda com logo, Início, Mapa, Ranking, Perfil e o botão "Nova visita". Conteúdo no centro |
| Computador largo (1280 px ou mais) | Terceira coluna à direita com destaques (Top 5 da semana; depois "Seu Quero ir" e "Quem seguir") |

- Toda tela tem URL própria, e o botão voltar do navegador funciona.
- Abrir uma tela começa no topo; o botão voltar devolve à posição anterior, com as páginas já carregadas das listas enquanto elas seguem na memória (depois de recarregar ou de alguns minutos fora, a posição pode não voltar). Filtrar ou buscar na mesma tela não volta ao topo.
- A página do restaurante abre por cima e volta para a aba de origem.
- Link "Pular para o conteúdo" como primeiro item focável.
- Rotas protegidas: sem sessão, a pessoa vai para `/entrar` e volta para a página que pediu depois de entrar; com sessão e sem perfil (`GET /api/me` devolve 404), vai para `/cadastro`. `/entrar` leva para o início quem já entrou. No login com o Google, a página pedida fica guardada na aba (`sessionStorage`) enquanto a pessoa está no Google, e o retorno é para `/entrar`, que leva até ela. Se o Google voltar com erro, ou com `?code=` sem abrir a sessão, `/entrar` mostra um aviso e a página pedida vale para a nova tentativa. Sem `sessionStorage`, a volta do Google leva ao início. Sem `localStorage`, o login com o Google não funciona: a tela avisa antes de sair e sugere o e-mail, e a sessão por e-mail dura até recarregar.

## 5. Telas

| Rota | Tela | Etapa do MVP | Estado no front |
|---|---|---|---|
| `/` | Início: saudação, "Buscar restaurante", botões "Registrar visita" e "Ver ranking" e feed "Todos", da visita mais recente para a mais antiga, com rolagem infinita e "Mostrar mais". Cada visita leva à pessoa e ao restaurante; comentário com mais de 6 linhas tem "Ver mais". Voltar mantém o que foi carregado e a posição; publicar uma visita, ou voltar ao início por um link depois de mais de 30 segundos, recarrega do começo. Tocar em "Início" estando nele volta ao topo e busca visitas novas; voltar ao app depois de 5 minutos ou mais, no topo, também | B a E | Exige login; pronto, sem curtir, "Quero ir", fotos, filtros e Top 5 |
| `/entrar` | Entrar e criar conta com o Google ou com e-mail e senha (Supabase); criar conta por e-mail avisa para conferir a caixa de entrada; volta do Google com erro, cancelamento ou falha na confirmação mostra o aviso; com o armazenamento bloqueado, o e-mail funciona e o Google avisa em vez de abrir | A | Pronto; Google depende do provedor ligado no Supabase |
| `/cadastro` | Completar perfil: @usuário com checagem de disponibilidade, nome, cidade (busca do IBGE) e cor do avatar | A | Pronto, aguardando teste com a API publicada |
| `/fontes` | Fontes dos dados: página pública, abre com ou sem sessão, sem redirecionar. Abertura com o Overture Maps, aviso de que os dados foram alterados em 29/12/2026, as fontes Meta e Microsoft (CDLA-Permissive-2.0), Foursquare (Apache-2.0, com o NOTICE integral em inglês) e AllThePlaces (CC0-1.0), cada uma com o link da licença. Linkada no fim de `/entrar` e de `/perfil` | B | Pronta |
| `/perfil`, `/u/:username` | Meu perfil (editar nome, cidade e cor; escolher a aparência; sair) e perfil de outra pessoa | A | Pronto, aguardando teste com a API publicada |
| `/nova-visita` | Registrar visita: restaurante pela busca (ou já escolhido, quando aberta pela página dele), estrelas começando em 4, até 20 pratos com nota e sugestão dos que o restaurante já tem, comentário; sem fotos até a etapa D. No celular, sem a barra de navegação e com "Publicar visita" fixo embaixo. Sair com algo preenchido pede confirmação (voltar e links); durante o envio, a pergunta avisa que a visita pode ser publicada mesmo assim. A sugestão de prato oferece "Cadastrar" só quando a lista veio completa; senão, "Usar". Depois de publicar, abre a página do restaurante com o aviso "Visita publicada!" e a tela sai do voltar. Sem resposta segura do servidor, o aviso pede para conferir na página do restaurante antes de reenviar, com o link para ela. O que está preenchido fica guardado como rascunho só neste aparelho, por conta e por 24 horas desde a última mudança, e volta ao abrir a tela (depois do login, de recarregar ou de fechar o navegador), com "Recuperamos o que você tinha preenchido." e "Começar de novo". O rascunho é apagado ao publicar (também o que outra aba guardou, se for igual ao publicado), ao confirmar "Sair" sem publicar, ao sair da conta, ao voltar o formulário ao início e depois de 24 horas; login expirado não apaga. Vindo da página de um restaurante, o rascunho do mesmo restaurante volta, com o prato clicado acrescentado; o de outro restaurante, ou sem restaurante, dá lugar à escolha nova quando a pessoa começa a preencher. Separado do rascunho, cada envio sem confirmação deixa uma marca neste aparelho: sempre que o restaurante marcado for o escolhido (pelo rascunho, pela página, pela busca ou por "Trocar"), o mesmo aviso aparece logo abaixo da escolha, sem impedir publicar. Esse é o único lugar dele, também quando a falha acaba de acontecer (a tela rola até o aviso); se a pessoa trocou de restaurante durante o envio, ele traz o link do restaurante enviado. A marca sai quando a confirmação aparece na tela (e leva as outras do mesmo restaurante), com a recusa certa da API (4xx) daquele envio, depois de 24 horas, ao sair da conta e quando outra conta entra; "Sair" do formulário e "Começar de novo" não a apagam | B | Pronta, sem fotos |
| `/mapa` | Meu mapa | E | "Em breve" |
| `/ranking` | Ranking | E | "Em breve" |
| `/buscar` | Busca de restaurante por nome ou bairro, a partir de 2 letras. Aberta pelo campo do início, o foco vai para o campo; o termo fica no endereço; "Mostrar mais" traz a página seguinte | B | Pronta |
| `/r/:id` | Página do restaurante: nome, cozinha, bairro, endereço (com o CEP, quando houver), "Abrir no Google Maps" (link externo em nova aba, que busca nome, endereço, bairro, cidade e CEP), nota, estrelas, total de avaliações, cardápio da galera e "Quem já foi". Comentário com mais de 6 linhas, em "Quem já foi" e nas avaliações dos pratos, tem "Ver mais". O primeiro prato abre sozinho, um fica aberto por vez e tocar no aberto fecha; o prato aberto fica no endereço, para o voltar do navegador reabri-lo. "Registrar visita", "Avaliar este prato" e "Adicionar um prato ao cardápio" levam a `/nova-visita` com o restaurante (e o prato) já escolhidos. "Voltar" leva à tela anterior, ou à busca em um link direto | B | Pronta, sem mapa, fotos, curtir e "Quero ir" |
| `/equipe/locais` | Locais importados, só para quem tem `admin`. Importar um arquivo `.json` de locais em lotes de até 25 e 16 KB, com "Parar" entre lotes; 429 espera e continua sozinho, outro erro para e mostra "Continuar". Lista com situação (Pendentes, Aprovados, Descartados), "Sem bairro", "Sem CEP", tipo de comida e busca, em páginas de 20. Seleção de até 50: aprovar, descartar, restaurar e corrigir vários; corrigir um. Aprovar atualiza a lista de restaurantes. Entrada no Perfil, junto de "Restaurantes" | B | Pronta |
| `/equipe/restaurantes` | Cadastro de restaurantes, só para quem tem `admin` em `GET /api/me`; os outros veem a página não encontrada. Entrada pelo item "Restaurantes" no Perfil. Lista com busca e filtro Todos, Ativos e Ocultos; criar e editar no mesmo formulário, com CEP obrigatório nos dois (a edição abre pela lista; recarga ou link direto volta para ela); ocultar e reativar ficam na lista: ocultar pede confirmação, reativar é direto | B | Pronto, aguardando teste com a API publicada |
| `*` | Página não encontrada | Pronto | Pronto |

Cada tela, ao ser construída, segue as seções 6 e 7.

Enquanto o login e o perfil são conferidos, a navegação já aparece, e o menu funciona. O que ocupa o lugar do conteúdo:

| Tela | Enquanto carrega |
|---|---|
| Início, busca, restaurante, perfil próprio e de outra pessoa | Esqueleto no formato da tela, o mesmo durante a conferência e enquanto os dados chegam |
| Nova visita | Spinner durante a conferência; depois, o formulário |
| Cadastro, entrar e telas da equipe | Spinner; a lista de restaurantes da equipe usa esqueleto |
| Botões em ação | Spinner no botão |

Antes de o site terminar de baixar, o navegador mostra uma estrutura neutra (logo, cor do topo e blocos) no tema certo. Quem não tem sessão vê essa estrutura sem a navegação.

Decisões do humano para a etapa B, em 23/12/2026:

- O feed real sai sem curtir, "Quero ir", espaço de foto e filtros; cada um entra na etapa em que a API existir.
- O Top 5 da semana, com dados provisórios, sai do início quando o feed for real e volta com o ranking.
- Enquanto não há seguir amigos (etapa C), "Quem já foi" vazio diz "Seja o primeiro a ir.".
- Enquanto não há mapa (etapa E), o aviso ao publicar é "Visita publicada!".

## 6. Estados obrigatórios de cada tela

| Estado | Como aparece |
|---|---|
| Carregando | Esqueleto ou spinner conforme a seção 5, sem pular o layout; nada de tela branca. O spinner só aparece depois de 300 ms |
| Espera longa | Depois de 5 segundos no primeiro carregamento de uma tela, na conferência ou em "Tentando de novo…": "Estamos acordando a cozinha. Pode levar um minutinho.". Um por tela, anunciado uma vez, sem empurrar o conteúdo; some quando a resposta chega ou vira erro. Não aparece em atualização de fundo |
| Atualizando | No feed, as visitas ficam na tela com um sinal discreto; se falhar, continuam, e o erro aparece com "Tentar de novo" |
| Vazio | Frase do PRD do produto (ex.: "Nada por aqui ainda.") e, quando fizer sentido, a ação que resolve |
| Erro | Mensagem curta do `detail` da API e botão "Tentar de novo"; erro de campo embaixo do campo |
| Sem conexão | O PWA mostra o que já foi carregado e avisa que está sem internet |
| Sucesso | Aviso curto (ex.: "Visita publicada e pino adicionado ao mapa!") que some sozinho e é anunciado ao leitor de tela |

## 7. Requisitos de acessibilidade e usabilidade

| ID | Requisito |
|---|---|
| UX-01 | Contraste mínimo 4,5:1 em texto e 3:1 em ícones e bordas de campo, nos temas claro e escuro |
| UX-02 | Alvos de toque com pelo menos 44 × 44 px e 8 px entre alvos vizinhos |
| UX-03 | Todo botão só com ícone tem rótulo acessível; ícones decorativos ficam ocultos do leitor de tela |
| UX-04 | Foco visível em tudo que é clicável, na ordem visual; nada de remover o contorno de foco |
| UX-05 | Formulários com rótulo visível (nunca só placeholder), teclado certo no celular (`type="email"`, `inputmode`), erro ao lado do campo, botão desabilitado com indicação de carregamento durante o envio |
| UX-06 | Cor nunca é o único sinal: nota em estrelas vem com o número, filtro ativo usa `aria-pressed`, aba ativa usa `aria-current` |
| UX-07 | Animações de 150 a 300 ms, só em `transform` e `opacity`, e desligadas com `prefers-reduced-motion` |
| UX-08 | Texto do corpo com 16 px ou mais; zoom do navegador nunca bloqueado; nenhuma rolagem horizontal da página |
| UX-09 | Respeita as áreas seguras do celular (entalhe e barra de gestos) |
| UX-10 | Tema claro por padrão, mesmo com o aparelho no escuro. Em `/perfil`, na seção Aparência, a pessoa escolhe Claro, Escuro ou Seguir o sistema. A escolha vale na hora, em todas as telas, e fica no aparelho (`localStorage`), inclusive depois de sair da conta |
| UX-11 | Imagens com `alt` descritivo (prato e restaurante), tamanho reservado antes de carregar e carregamento sob demanda |
| UX-12 | Feed carrega em até 2 s no 4G (PRD do produto); listas longas paginadas |

## 8. Dados provisórios

Enquanto a API de uma tela não existe, a tela pode mostrar dados falsos de `src/mocks/`, com estas regras:

- Só `pages/` importa de `src/mocks/`; componentes de `features/` recebem os dados por propriedade, para a troca pela API ser só na página.
- `src/mocks/README.md` lista cada arquivo, a tela que usa e quando sai.
- O PR que liga a tela à API apaga o arquivo provisório e a linha do README no mesmo PR.
- Dados provisórios nunca têm nome, foto ou contato de pessoa real.

## 9. Fora do escopo do front no MVP

Notificações push, modo offline com escrita, animações de transição entre telas e apps nativos.
