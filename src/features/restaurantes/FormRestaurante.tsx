import { CircleAlert, MapPin } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ClipboardEvent, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Alert } from '@/components/ui/alert'
import { ErroDoBloco } from '@/components/ui/erro-do-bloco'
import { Button } from '@/components/ui/button'
import { CampoTexto } from '@/components/ui/campo-texto'
import { Combobox } from '@/components/ui/combobox'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ApiError, errosDosCampos, mensagemDoErro } from '@/lib/apiError'
import { maximoDoNomeDoRestaurante } from '@/lib/restaurantes'
import { maximoDeLetras, useCampoCidade } from '@/lib/cidades'
import { normalizarTexto } from '@/lib/texto'
import { digitosDoCep, erroDoCep, formatarCep } from '@/lib/cep'
import type { MudancasRestaurante, NovoRestaurante, Restaurante } from './api'
import { lerCoordenada, lerPar, textoDaCoordenada } from './coordenadas'
import { CampoCep } from './CampoCep'
import { useCozinhas, useSalvarRestaurante } from './hooks'
import { Spinner } from '@/components/ui/spinner'
import { useErroDoBloco } from '@/lib/useErroDoBloco'

const campos = ['name', 'address', 'postalCode', 'neighborhood', 'cityId', 'cuisineId', 'lat', 'lng'] as const

type Campo = (typeof campos)[number]
type Erros = Partial<Record<Campo, string>>

type FormRestauranteProps = {
  restaurante?: Restaurante
  onSalvo: () => void
  onSemMudanca: () => void
  onCancelar: () => void
  onSemPermissao: () => void
}

function errosDaApi(erro: unknown): Erros {
  const recebidos = errosDosCampos(erro)
  return Object.fromEntries(campos.filter((campo) => recebidos[campo]).map((campo) => [campo, recebidos[campo]]))
}

function mudancasDo(restaurante: Restaurante, dados: NovoRestaurante): MudancasRestaurante {
  const atual: Partial<NovoRestaurante> = {
    name: restaurante.name,
    address: restaurante.address,
    postalCode: restaurante.postalCode ?? undefined,
    neighborhood: restaurante.neighborhood,
    cityId: restaurante.city?.id,
    cuisineId: restaurante.cuisine?.id,
    lat: restaurante.lat,
    lng: restaurante.lng,
  }
  return Object.fromEntries(campos.filter((campo) => dados[campo] !== atual[campo]).map((campo) => [campo, dados[campo]]))
}

export function FormRestaurante({ restaurante, onSalvo, onSemMudanca, onCancelar, onSemPermissao }: FormRestauranteProps) {
  const [nome, setNome] = useState(restaurante?.name ?? '')
  const [endereco, setEndereco] = useState(restaurante?.address ?? '')
  const [cep, setCep] = useState(formatarCep(restaurante?.postalCode ?? ''))
  const [bairro, setBairro] = useState(restaurante?.neighborhood ?? '')
  const [cozinha, setCozinha] = useState(String(restaurante?.cuisine?.id ?? ''))
  const [latitude, setLatitude] = useState(textoDaCoordenada(restaurante?.lat))
  const [longitude, setLongitude] = useState(textoDaCoordenada(restaurante?.lng))
  const [tentouEnviar, setTentouEnviar] = useState(false)
  const [errosServidor, setErrosServidor] = useState<Erros>({})
  const formRef = useRef<HTMLFormElement>(null)
  const cidadeRef = useRef<HTMLInputElement>(null)
  const salvarRef = useRef<HTMLButtonElement>(null)
  const cozinhaId = useId()
  const cozinhas = useCozinhas()
  const erroDasCozinhas = useErroDoBloco(cozinhas)
  const cozinhaRef = useRef<HTMLButtonElement>(null)
  const [cozinhaAberta, setCozinhaAberta] = useState(false)
  const salvar = useSalvarRestaurante(onSemPermissao)
  const cidade = useCampoCidade(restaurante?.city ?? null, () => limpar('cityId'))

  const lat = lerCoordenada(latitude, 90)
  const lng = lerCoordenada(longitude, 180)
  const errosLocais: Erros = {
    name: nome.trim() ? undefined : 'Digite o nome do restaurante.',
    address: endereco.trim() ? undefined : 'Digite o endereço.',
    postalCode: erroDoCep(cep),
    neighborhood: bairro.trim() ? undefined : 'Digite o bairro.',
    cityId: cidade.cidade ? undefined : 'Escolha uma cidade da lista.',
    cuisineId: cozinha ? undefined : 'Escolha o tipo de comida.',
    lat: lat === undefined ? 'Digite um número de -90 a 90.' : undefined,
    lng: lng === undefined ? 'Digite um número de -180 a 180.' : undefined,
  }
  const erroDe = (campo: Campo) => (tentouEnviar ? errosLocais[campo] : undefined) ?? errosServidor[campo]

  const opcoes = cozinhas.data ?? (restaurante?.cuisine ? [restaurante.cuisine] : [])
  const erroGeral = salvar.isError && Object.keys(errosDaApi(salvar.error)).length === 0 ? mensagemDoErro(salvar.error) : undefined
  const repetido = salvar.error instanceof ApiError && salvar.error.status === 409

  useEffect(() => {
    if (erroGeral) {
      salvarRef.current?.scrollIntoView?.({ block: 'nearest' })
    }
  }, [erroGeral])

  function limpar(campo: Campo) {
    setErrosServidor((atuais) => ({ ...atuais, [campo]: undefined }))
  }

  function mudar(campo: Campo, guardar: (valor: string) => void, valor: string) {
    guardar(normalizarTexto(valor))
    limpar(campo)
  }

  function focar(campo: Campo) {
    const elemento =
      campo === 'cityId' ? cidadeRef.current : campo === 'cuisineId' ? cozinhaRef.current : formRef.current?.querySelector<HTMLElement>(`[name="${campo}"]`)
    elemento?.focus()
    elemento?.scrollIntoView?.({ block: 'center' })
  }

  function colarPar(evento: ClipboardEvent<HTMLInputElement>) {
    const par = lerPar(evento.clipboardData.getData('text'))
    if (!par) {
      return
    }
    evento.preventDefault()
    mudar('lat', setLatitude, par[0])
    mudar('lng', setLongitude, par[1])
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (salvar.isPending) {
      return
    }
    setTentouEnviar(true)
    const invalido = campos.find((campo) => errosLocais[campo])
    if (invalido || lat === undefined || lng === undefined || cidade.cidade?.id === undefined) {
      if (invalido) {
        focar(invalido)
      }
      return
    }
    const dados: NovoRestaurante = {
      name: nome.trim(),
      address: endereco.trim(),
      postalCode: digitosDoCep(cep),
      neighborhood: bairro.trim(),
      cityId: cidade.cidade.id,
      cuisineId: Number(cozinha),
      lat,
      lng,
    }
    const opcoesDoEnvio = {
      onSuccess: onSalvo,
      onError: (erro: unknown) => {
        const recebidos = errosDaApi(erro)
        setErrosServidor(recebidos)
        const recusado = campos.find((campo) => recebidos[campo])
        if (recusado) {
          focar(recusado)
        }
      },
    }
    if (!restaurante?.id) {
      salvar.mutate({ dados }, opcoesDoEnvio)
      return
    }
    const mudancas = mudancasDo(restaurante, dados)
    if (Object.keys(mudancas).length === 0) {
      onSemMudanca()
      return
    }
    salvar.mutate({ id: restaurante.id, dados: mudancas }, opcoesDoEnvio)
  }

  return (
    <form ref={formRef} noValidate onSubmit={enviar} className="flex flex-col gap-5">
      <CampoTexto
        rotulo="Nome"
        name="name"
        autoComplete="off"
        autoCapitalize="words"
        maxLength={maximoDoNomeDoRestaurante}
        value={nome}
        onChange={(evento) => mudar('name', setNome, evento.target.value)}
        erro={erroDe('name')}
      />
      <CampoTexto
        rotulo="Endereço"
        name="address"
        autoComplete="off"
        maxLength={200}
        value={endereco}
        onChange={(evento) => mudar('address', setEndereco, evento.target.value)}
        erro={erroDe('address')}
      />
      <CampoCep
        rotulo="CEP"
        name="postalCode"
        descricao="Ex.: 77001-234."
        valor={cep}
        onValor={(valor) => mudar('postalCode', setCep, valor)}
        erro={erroDe('postalCode')}
      />
      <CampoTexto
        rotulo="Bairro"
        name="neighborhood"
        autoComplete="off"
        autoCapitalize="words"
        maxLength={80}
        value={bairro}
        onChange={(evento) => mudar('neighborhood', setBairro, evento.target.value)}
        erro={erroDe('neighborhood')}
      />
      <Combobox
        inputRef={cidadeRef}
        rotulo="Cidade"
        rotuloDaLista="Cidades encontradas"
        rotuloLimpar="Limpar cidade"
        icone={MapPin}
        maxLength={maximoDeLetras}
        placeholder="Digite 2 letras ou mais"
        {...cidade.combobox}
        erro={erroDe('cityId')}
      />
      <Field>
        <FieldLabel htmlFor={cozinhaId}>Tipo de comida</FieldLabel>
        <Select
          value={cozinha}
          open={cozinhaAberta && opcoes.length > 0}
          onOpenChange={(proxima) => setCozinhaAberta(proxima && opcoes.length > 0)}
          onValueChange={(valor) => {
            if (valor) {
              mudar('cuisineId', setCozinha, valor)
            }
          }}
        >
          <SelectTrigger
            ref={cozinhaRef}
            id={cozinhaId}
            aria-invalid={erroDe('cuisineId') ? true : undefined}
            aria-describedby={erroDe('cuisineId') ? `${cozinhaId}-erro` : undefined}
          >
            <SelectValue placeholder={cozinhas.isPending ? 'Carregando…' : 'Escolha'} />
          </SelectTrigger>
          <SelectContent>
            {opcoes.map((opcao) => (
              <SelectItem key={opcao.id} value={String(opcao.id)}>
                {opcao.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldError id={`${cozinhaId}-erro`}>{erroDe('cuisineId')}</FieldError>
        {Boolean(erroDasCozinhas) && (
          <ErroDoBloco destinoRef={cozinhaRef} erro={erroDasCozinhas} carregando={cozinhas.isFetching} onTentarDeNovo={() => void cozinhas.refetch()} />
        )}
      </Field>
      <CampoTexto
        rotulo="Latitude"
        name="lat"
        inputMode="text"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        descricao="Ex.: -10.184000. Cole o par do mapa aqui para preencher os dois."
        value={latitude}
        onPaste={colarPar}
        onChange={(evento) => mudar('lat', setLatitude, evento.target.value)}
        erro={erroDe('lat')}
      />
      <CampoTexto
        rotulo="Longitude"
        name="lng"
        inputMode="text"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        descricao="Ex.: -48.333000."
        value={longitude}
        onChange={(evento) => mudar('lng', setLongitude, evento.target.value)}
        erro={erroDe('lng')}
      />

      {erroGeral && (
        <Alert role="alert" variant="destructive">
          <CircleAlert aria-hidden="true" />
          <div className="flex flex-col items-start gap-2">
            <p>{erroGeral}</p>
            {repetido && (
              <>
                <p>Se ele estiver oculto, procure entre os ocultos e reative.</p>
                <Button asChild variant="outline" size="sm">
                  <Link to={`/equipe/restaurantes?${new URLSearchParams({ status: 'hidden', q: nome.trim() })}`}>Ver ocultos</Link>
                </Button>
              </>
            )}
          </div>
        </Alert>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" className="min-h-13.5" onClick={onCancelar} disabled={salvar.isPending}>
          Cancelar
        </Button>
        <Button ref={salvarRef} className="min-h-13.5 scroll-mb-2" type="submit" aria-disabled={salvar.isPending || undefined}>
          {salvar.isPending && <Spinner />}
          {salvar.isPending ? 'Salvando…' : 'Salvar'}
        </Button>
      </div>
    </form>
  )
}
