import { CircleAlert } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { useSearchParams } from 'react-router'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { ErroDoBloco } from '@/components/ui/erro-do-bloco'
import { Esqueletos } from '@/components/ui/esqueletos'
import { ListaAgrupada } from '@/components/ui/lista-agrupada'
import { MostrarMais } from '@/components/ui/mostrar-mais'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { mensagemDoErro } from '@/lib/apiError'
import { useErroDoBloco } from '@/lib/useErroDoBloco'
import { useSelectComOpcoes } from '@/lib/useSelectComOpcoes'
import { estaAVistaAntesDaBarra, estaInteiroAVista, focarAVista, type ItemMarcado } from './alvoDaBarra'
import type { Candidato } from './api'
import { BarraDeSelecao } from './BarraDeSelecao'
import { CorrigirCandidato } from './CorrigirCandidato'
import { CorrigirVarios } from './CorrigirVarios'
import { camposDaFaltaParaApi, camposQueFaltam, limiteDaSelecao, type FalhaDoLote, type SituacaoDoCandidato } from './candidatos'
import { useCozinhas } from './hooks'
import { candidatosDasPaginas, useAcaoEmCandidatos, useListaDeCandidatos, type AcaoEmLote } from './hooksCandidatos'
import { ItemDeCandidato } from './ItemDeCandidato'
import { ResultadoDeAcaoCartao, type ResultadoDeAcao } from './ResultadoDeAcao'
import { cn } from '@/lib/utils'

const situacoes: { valor: SituacaoDoCandidato; rotulo: string }[] = [
  { valor: 'pending', rotulo: 'Pendentes' },
  { valor: 'approved', rotulo: 'Aprovados' },
  { valor: 'discarded', rotulo: 'Descartados' },
]

const vazios: Record<SituacaoDoCandidato, string> = {
  pending: 'Nenhum local pendente. Importe um arquivo para começar.',
  approved: 'Nenhum local aprovado ainda.',
  discarded: 'Nenhum local descartado.',
}

const rotulosDaContagem: Record<SituacaoDoCandidato, [string, string]> = {
  pending: ['pendente', 'pendentes'],
  approved: ['aprovado', 'aprovados'],
  discarded: ['descartado', 'descartados'],
}

const numero = new Intl.NumberFormat('pt-BR')
const mensagemDoLimite = `Limite de ${limiteDaSelecao} locais.`
const coluna = 'mx-auto flex w-full max-w-[45rem] flex-col'

type ListaDeCandidatosProps = {
  busca: string
  onAviso: (aviso: string) => void
  onSemPermissao: () => void
  tituloRef: RefObject<HTMLHeadingElement | null>
}

export function ListaDeCandidatos({ busca, onAviso, onSemPermissao, tituloRef }: ListaDeCandidatosProps) {
  const [parametros, setParametros] = useSearchParams()
  const situacao = situacoes.find((item) => item.valor === parametros.get('status'))?.valor ?? 'pending'
  const semBairro = parametros.get('semBairro') === '1'
  const semCep = parametros.get('semCep') === '1'
  const tipo = parametros.get('tipo') ?? ''
  const filtros = {
    q: busca || undefined,
    status: situacao,
    cuisineId: tipo ? Number(tipo) : undefined,
    missingNeighborhood: semBairro || undefined,
    missingPostalCode: semCep || undefined,
  }
  const chave = [situacao, busca, tipo, semBairro, semCep].join('|')
  const lista = useListaDeCandidatos(filtros, onSemPermissao)
  const erro = useErroDoBloco(lista)
  const itens = candidatosDasPaginas(lista.data)
  const total = lista.data?.pages.at(-1)?.totalItems ?? 0
  const cozinhas = useCozinhas()
  const acao = useAcaoEmCandidatos(onSemPermissao)
  const tipoRef = useRef<HTMLButtonElement>(null)
  const erroDasCozinhas = useErroDoBloco(cozinhas)
  const aberturaDoTipo = useSelectComOpcoes(cozinhas.data !== undefined || cozinhas.isError)
  const tipoNaLista = (cozinhas.data ?? []).some((cozinha) => String(cozinha.id) === tipo)
  const textoDoTipoSemLista = tipo === '' || tipoNaLista ? undefined : cozinhas.isPending ? 'Carregando…' : 'Tipo'

  const [selecao, setSelecao] = useState<{ chave: string; ids: string[] }>({ chave: '', ids: [] })
  const visiveis = new Set(itens.map((item) => item.id ?? ''))
  const selecionados = (selecao.chave === chave ? selecao.ids : []).filter((id) => visiveis.has(id))

  if (selecao.chave !== chave) {
    setSelecao({ chave, ids: [] })
  }
  const podeSelecionar = situacao !== 'approved'
  const [resultado, setResultado] = useState<ResultadoDeAcao>()
  const [erroDaAcao, setErroDaAcao] = useState<string>()
  const [aviso, setAviso] = useState<string>()
  const [corrigirVarios, setCorrigirVarios] = useState(false)
  const [paraCorrigir, setParaCorrigir] = useState<Candidato>()
  const origemRef = useRef<HTMLElement | null>(null)
  const tituloResultadoRef = useRef<HTMLHeadingElement>(null)
  const listaRef = useRef<HTMLUListElement>(null)
  const itemMarcadoRef = useRef<ItemMarcado | null>(null)
  const vizinhoRef = useRef<string | undefined>(undefined)
  const focoPendenteRef = useRef<HTMLElement | null>(null)
  const doCartaoRef = useRef(false)
  const cabecalhoRef = useRef<HTMLButtonElement>(null)
  const contagemRef = useRef<HTMLParagraphElement>(null)
  const [pedidoDeFoco, setPedidoDeFoco] = useState<{ destino: 'cabecalho' | 'lista'; vez: number }>({ destino: 'lista', vez: 0 })

  const pedirFoco = (destino: 'cabecalho' | 'lista') => setPedidoDeFoco((atual) => ({ destino, vez: atual.vez + 1 }))

  useEffect(() => {
    if (pedidoDeFoco.vez === 0) {
      return
    }
    const cabecalho = cabecalhoRef.current ?? (contagemRef.current?.textContent ? contagemRef.current : tituloRef.current)
    if (pedidoDeFoco.destino === 'cabecalho') {
      focarAVista(cabecalho)
      return
    }
    const marcado = focoPendenteRef.current
    focoPendenteRef.current = null
    const caixas = Array.from(listaRef.current?.querySelectorAll<HTMLElement>('li[data-candidato] [role=checkbox]') ?? [])
    const destino = marcado?.isConnected && estaInteiroAVista(marcado) ? marcado : caixas.find(estaInteiroAVista)
    focarAVista(destino ?? cabecalho)
  }, [pedidoDeFoco, tituloRef])

  useEffect(() => {
    if (selecionados.length === 0) {
      itemMarcadoRef.current = null
    }
  }, [selecionados.length])

  const devolverFoco = useCallback(() => {
    const origem = origemRef.current
    const vizinho = vizinhoRef.current
    const doCartao = doCartaoRef.current
    vizinhoRef.current = undefined
    doCartaoRef.current = false
    if (origem?.isConnected) {
      focarAVista(origem)
      return
    }
    if (doCartao && tituloResultadoRef.current) {
      focarAVista(tituloResultadoRef.current)
      return
    }
    const itemVizinho = vizinho ? listaRef.current?.querySelector<HTMLElement>(`li[data-candidato="${vizinho}"] [role=checkbox]`) : null
    focarAVista(itemVizinho ?? listaRef.current?.querySelector<HTMLElement>('li[data-candidato] [role=checkbox]') ?? tituloRef.current)
  }, [tituloRef])

  function mudarFiltro(nome: string, valor: string | undefined) {
    const novos = new URLSearchParams(parametros)
    if (valor) {
      novos.set(nome, valor)
    } else {
      novos.delete(nome)
    }
    setParametros(novos, { replace: true, preventScrollReset: true })
    setAviso(undefined)
    setErroDaAcao(undefined)
  }

  function alternar(candidato: Candidato, origem: HTMLElement) {
    if (!candidato.id) {
      return
    }
    origemRef.current = origem
    setAviso(undefined)
    if (selecionados.includes(candidato.id)) {
      const restantes = selecionados.filter((id) => id !== candidato.id)
      setSelecao({ chave, ids: restantes })
      if (restantes.length === 0) {
        setErroDaAcao(undefined)
      }
      return
    }
    if (selecionados.length >= limiteDaSelecao) {
      setAviso(mensagemDoLimite)
      return
    }
    itemMarcadoRef.current = { elemento: origem, visivelAntes: estaAVistaAntesDaBarra(origem) }
    setSelecao({ chave, ids: [...selecionados, candidato.id] })
  }

  const elegiveis = itens.filter((item) => podeSelecionar && item.id && !selecionados.includes(item.id))
  const vagas = Math.max(limiteDaSelecao - selecionados.length, 0)
  const quantosSelecionar = Math.min(elegiveis.length, vagas)

  function selecionarDaLista() {
    const escolhidos = elegiveis.slice(0, vagas).map((item) => item.id ?? '')
    setSelecao({ chave, ids: [...selecionados, ...escolhidos] })
    setAviso(elegiveis.length > vagas ? mensagemDoLimite : undefined)
  }

  function limparSelecao() {
    setSelecao({ chave, ids: [] })
    setAviso(undefined)
    setErroDaAcao(undefined)
  }

  function limparPelaBarra() {
    focoPendenteRef.current = itemMarcadoRef.current?.elemento ?? null
    limparSelecao()
    pedirFoco('lista')
  }

  function nomesDos(candidatos: Candidato[]) {
    return Object.fromEntries(candidatos.map((candidato) => [candidato.id ?? '', candidato.name ?? 'Local']))
  }

  function tirarFalha(id: string) {
    setResultado((atual) => (atual ? { ...atual, falhas: atual.falhas.filter((falha: FalhaDoLote) => falha.id !== id) } : atual))
  }

  function resolverFalha(id: string, candidato: Candidato) {
    const faltas = camposQueFaltam(candidato)
    setResultado((atual) =>
      atual
        ? {
            ...atual,
            falhas: atual.falhas.flatMap((falha: FalhaDoLote) => {
              if (falha.id !== id || falha.reason !== 'missing_data') {
                return [falha]
              }
              return faltas.length === 0 ? [] : [{ ...falha, missingFields: camposDaFaltaParaApi(faltas) }]
            }),
          }
        : atual,
    )
  }

  function retirarDaSelecao(retirados: string[]) {
    setSelecao((atual) => ({ chave: atual.chave, ids: atual.ids.filter((id) => !retirados.includes(id)) }))
  }

  function executar(acaoPedida: AcaoEmLote) {
    const ids = selecionados
    const candidatos = itens.filter((item) => ids.includes(item.id ?? ''))
    setErroDaAcao(undefined)
    acao.mutate(
      { acao: acaoPedida, ids },
      {
        onSuccess: (lote) => {
          const falhas = lote.failures ?? []
          setResultado({ acao: acaoPedida, feitos: lote.done ?? 0, falhas, nomes: nomesDos(candidatos) })
          retirarDaSelecao(ids)
          window.setTimeout(() => tituloResultadoRef.current?.focus())
        },
        onError: (erroDaRequisicao) => setErroDaAcao(mensagemDoErro(erroDaRequisicao)),
      },
    )
  }

  function descartarUm(id: string, origem: HTMLElement) {
    origemRef.current = origem
    const candidatos = itens.filter((item) => item.id === id)
    acao.mutate(
      { acao: 'descartar', ids: [id] },
      {
        onSuccess: (lote) => {
          const falhas = lote.failures ?? []
          tirarFalha(id)
          setResultado((atual) =>
            atual
              ? { ...atual, erro: undefined, falhas: [...atual.falhas, ...falhas], nomes: { ...atual.nomes, ...nomesDos(candidatos) } }
              : { acao: 'descartar', feitos: lote.done ?? 0, falhas, nomes: nomesDos(candidatos) },
          )
          window.setTimeout(() => tituloResultadoRef.current?.focus())
        },
        onError: (erroDaRequisicao) => erroNoCartao(mensagemDoErro(erroDaRequisicao)),
      },
    )
  }

  function erroNoCartao(mensagem: string) {
    if (resultado) {
      setResultado((atual) => (atual ? { ...atual, erro: mensagem } : atual))
    } else {
      setErroDaAcao(mensagem)
    }
  }

  function pedirCorrecao(candidato: Candidato, origem: HTMLElement) {
    const indice = itens.findIndex((item) => item.id === candidato.id)
    vizinhoRef.current = (itens[indice + 1] ?? itens[indice - 1])?.id
    doCartaoRef.current = false
    origemRef.current = origem
    setErroDaAcao(undefined)
    setResultado((atual) => (atual?.erro ? { ...atual, erro: undefined } : atual))
    setParaCorrigir(candidato)
  }

  function corrigirDoCartao(id: string, origem: HTMLElement) {
    const atual = itens.find((item) => item.id === id)
    if (!atual) {
      erroNoCartao('Este local não aparece com os filtros atuais. Mude o filtro ou atualize a lista.')
      void lista.refetch()
      return
    }
    pedirCorrecao(atual, origem)
    doCartaoRef.current = true
  }

  return (
    <div className="flex flex-col">
      {resultado && (
        <div className={cn(coluna, 'pb-8')}>
          <ResultadoDeAcaoCartao
            resultado={resultado}
            tituloRef={tituloResultadoRef}
            onCorrigir={corrigirDoCartao}
            onDescartar={descartarUm}
            onFechar={() => {
              setResultado(undefined)
              pedirFoco('cabecalho')
            }}
          />
        </div>
      )}

      <section className={cn(coluna, 'gap-4')}>
        <div role="group" aria-label="Situação" className="flex flex-wrap gap-2">
          {situacoes.map((item) => (
            <Chip key={item.valor} selected={item.valor === situacao} onClick={() => mudarFiltro('status', item.valor === 'pending' ? undefined : item.valor)}>
              {item.rotulo}
            </Chip>
          ))}
        </div>

        {Boolean(erroDasCozinhas) && <ErroDoBloco destinoRef={tipoRef} erro={erroDasCozinhas} carregando={cozinhas.isFetching} onTentarDeNovo={() => void cozinhas.refetch()} />}

        <div role="group" aria-label="Filtros" className="flex flex-wrap items-center gap-2">
          <Chip selected={semBairro} onClick={() => mudarFiltro('semBairro', semBairro ? undefined : '1')}>
            Sem bairro
          </Chip>
          <Chip selected={semCep} onClick={() => mudarFiltro('semCep', semCep ? undefined : '1')}>
            Sem CEP
          </Chip>
          <div className="min-w-44">
            <Select value={tipo} {...aberturaDoTipo} onValueChange={(valor) => mudarFiltro('tipo', valor === 'todos' ? undefined : valor)}>
              <SelectTrigger ref={tipoRef} aria-label="Tipo de comida" className="h-11 rounded-full px-4 text-[0.9375rem]">
                <SelectValue placeholder="Tipo">{textoDoTipoSemLista}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os tipos</SelectItem>
                {(cozinhas.data ?? []).map((cozinha) => (
                  <SelectItem key={cozinha.id} value={String(cozinha.id)}>
                    {cozinha.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      <div className={cn(coluna, 'gap-4 pt-6', selecionados.length > 0 && 'pb-40')}>
        {erroDaAcao && selecionados.length === 0 && (
          <Alert role="alert" variant="destructive">
            <CircleAlert aria-hidden="true" />
            <p>{erroDaAcao}</p>
          </Alert>
        )}

        {aviso && selecionados.length === 0 && (
          <p role="status" className="px-1 font-medium">
            {aviso}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p ref={contagemRef} tabIndex={-1} aria-live="polite" className="px-1 text-[0.9375rem] text-muted-foreground empty:absolute">
            {itens.length > 0 && `${numero.format(total)} ${total === 1 ? rotulosDaContagem[situacao][0] : rotulosDaContagem[situacao][1]}`}
          </p>
          {podeSelecionar && itens.length > 0 && (selecionados.length > 0 || quantosSelecionar > 0) && (
            <Button
              ref={cabecalhoRef}
              type="button"
              variant="livre"
              className="min-h-11 px-3"
              onClick={() => (selecionados.length > 0 ? limparSelecao() : selecionarDaLista())}
            >
              {selecionados.length > 0 ? 'Limpar seleção' : `Selecionar os ${numero.format(quantosSelecionar)} da lista`}
            </Button>
          )}
        </div>

        {lista.isPending && !erro && <Esqueletos agrupado rotulo="Carregando locais…" className="h-37.5" />}

        {Boolean(erro) && <ErroDoBloco destinoRef={tituloRef} erro={erro} carregando={lista.isFetching} onTentarDeNovo={() => void lista.refetch()} />}

        {lista.isSuccess && itens.length === 0 && (
          <p role="status" className="py-8 text-center text-muted-foreground">
            {busca || semBairro || semCep || tipo ? 'Nenhum local encontrado com estes filtros.' : vazios[situacao]}
          </p>
        )}

        {itens.length > 0 && (
          <ListaAgrupada ref={listaRef}>
            {itens.map((candidato) => (
              <ItemDeCandidato
                key={candidato.id}
                candidato={candidato}
                selecionavel={podeSelecionar}
                selecionado={selecionados.includes(candidato.id ?? '')}
                bloqueadoPeloLimite={selecionados.length >= limiteDaSelecao}
                onAlternar={alternar}
                onCorrigir={pedirCorrecao}
              />
            ))}
          </ListaAgrupada>
        )}

        <MostrarMais
          key={chave}
          temMais={lista.hasNextPage && (!lista.isError || lista.isFetchNextPageError)}
          carregando={lista.isFetchingNextPage}
          erro={lista.isFetchNextPageError ? mensagemDoErro(lista.error) : undefined}
          ocorrenciaDoErro={lista.errorUpdatedAt}
          quantidade={itens.length}
          listaRef={listaRef}
          tituloRef={tituloRef}
          onCarregar={() => void lista.fetchNextPage()}
        />
      </div>

      {selecionados.length > 0 && (
        <BarraDeSelecao
          quantidade={selecionados.length}
          situacao={situacao}
          ocupada={acao.isPending}
          erro={erroDaAcao}
          aviso={aviso}
          alvoRef={itemMarcadoRef}
          onAprovar={() => executar('aprovar')}
          onDescartar={() => executar('descartar')}
          onCorrigir={(origem) => {
            origemRef.current = origem
            setCorrigirVarios(true)
          }}
          onRestaurar={() => executar('restaurar')}
          onLimpar={limparPelaBarra}
        />
      )}

      {corrigirVarios && (
        <CorrigirVarios
          ids={selecionados}
          onDevolverFoco={devolverFoco}
          onFechar={() => setCorrigirVarios(false)}
          onConcluir={(lote) => {
            const candidatos = itens.filter((item) => selecionados.includes(item.id ?? ''))
            const falhas = lote.failures ?? []
            setCorrigirVarios(false)
            setResultado({ acao: 'corrigir', feitos: lote.done ?? 0, falhas, nomes: nomesDos(candidatos) })
            retirarDaSelecao(selecionados)
            window.setTimeout(() => tituloResultadoRef.current?.focus())
          }}
          onSemPermissao={onSemPermissao}
        />
      )}

      {paraCorrigir && (
        <CorrigirCandidato
          candidato={paraCorrigir}
          onDevolverFoco={devolverFoco}
          onFechar={(indisponivel) => {
            if (indisponivel && paraCorrigir.id) {
              tirarFalha(paraCorrigir.id)
            }
            setParaCorrigir(undefined)
          }}
          onSalvo={(mensagem, atualizado) => {
            const id = paraCorrigir.id ?? ''
            setParaCorrigir(undefined)
            if (atualizado) {
              resolverFalha(id, atualizado)
            }
            onAviso(mensagem)
          }}
          onSemPermissao={onSemPermissao}
        />
      )}
    </div>
  )
}
