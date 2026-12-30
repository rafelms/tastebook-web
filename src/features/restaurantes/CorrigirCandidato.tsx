import { CircleAlert, MapPin } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Alert } from '@/components/ui/alert'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { CampoTexto } from '@/components/ui/campo-texto'
import { Combobox } from '@/components/ui/combobox'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { ApiError, errosDosCampos, mensagemDoErro } from '@/lib/apiError'
import { digitosDoCep, erroDoCep, formatarCep } from '@/lib/cep'
import { maximoDeLetras, useCampoCidade } from '@/lib/cidades'
import { normalizarTexto } from '@/lib/texto'
import type { Candidato, CorrecaoDoCandidato } from './api'
import { CampoCep } from './CampoCep'
import { lerCoordenada, lerPar, textoDaCoordenada } from './coordenadas'
import { useCozinhas } from './hooks'
import { ErroDoBloco } from '@/components/ui/erro-do-bloco'
import { useErroDoBloco } from '@/lib/useErroDoBloco'
import { useCorrigirCandidatos } from './hooksCandidatos'
import { useSelectComOpcoes } from '@/lib/useSelectComOpcoes'

const campos = ['name', 'address', 'postalCode', 'neighborhood', 'cityId', 'cuisineId', 'lat', 'lng'] as const
type Campo = (typeof campos)[number]
type Erros = Partial<Record<Campo, string>>

type CorrigirCandidatoProps = {
  candidato: Candidato
  onFechar: (indisponivel: boolean) => void
  onSalvo: (mensagem: string, atualizado?: Candidato) => void
  onDevolverFoco: () => void
  onSemPermissao: () => void
}

const naoApaga = 'Não dá para apagar. Escreva o novo valor.'

function erroDaApiNoFormulario(erro: unknown): Erros {
  const recebidos = errosDosCampos(erro)
  return Object.fromEntries(campos.filter((campo) => recebidos[campo]).map((campo) => [campo, recebidos[campo]])) as Erros
}

export function CorrigirCandidato({ candidato, onFechar, onSalvo, onDevolverFoco, onSemPermissao }: CorrigirCandidatoProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const cidadeRef = useRef<HTMLInputElement>(null)
  const tipoRef = useRef<HTMLButtonElement>(null)
  const nomeRef = useRef<HTMLInputElement>(null)
  const rodapeRef = useRef<HTMLDivElement>(null)
  const fecharRef = useRef<HTMLButtonElement>(null)
  const cozinhas = useCozinhas()
  const erroDasCozinhas = useErroDoBloco(cozinhas)
  const abertura = useSelectComOpcoes((cozinhas.data?.length ?? 0) > 0)
  const [ausente, setAusente] = useState<string>()
  const correcao = useCorrigirCandidatos(onSemPermissao)
  const cidade = useCampoCidade(candidato.city ?? null)
  const [nome, setNome] = useState(candidato.name ?? '')
  const [endereco, setEndereco] = useState(candidato.address ?? '')
  const [bairro, setBairro] = useState(candidato.neighborhood ?? '')
  const [cep, setCep] = useState(formatarCep(candidato.postalCode ?? ''))
  const [tipo, setTipo] = useState(candidato.cuisine ? String(candidato.cuisine.id) : '')
  const [latitude, setLatitude] = useState(textoDaCoordenada(candidato.lat))
  const [longitude, setLongitude] = useState(textoDaCoordenada(candidato.lng))
  const [errosLocais, setErrosLocais] = useState<Erros>({})
  const [errosDaApi, setErrosDaApi] = useState<Erros>({})
  const [erroGeral, setErroGeral] = useState<string>()
  const mensagemDeErro = ausente ?? erroGeral

  useEffect(() => {
    if (!mensagemDeErro) {
      return
    }
    if (ausente) {
      fecharRef.current?.focus({ preventScroll: true })
    }
    rodapeRef.current?.scrollIntoView?.({ block: 'nearest' })
  }, [mensagemDeErro, ausente])

  function limpar(campo: Campo) {
    setErrosDaApi((atuais) => ({ ...atuais, [campo]: undefined }))
    setErrosLocais((atuais) => ({ ...atuais, [campo]: undefined }))
  }

  function mudar<T>(alterar: (valor: T) => void, campo: Campo, valor: T) {
    alterar(valor)
    limpar(campo)
  }

  function montar(): { mudancas: CorrecaoDoCandidato; erros: Erros } {
    const erros: Erros = {}
    const mudancas: CorrecaoDoCandidato = {}
    const nomeLimpo = nome.trim()
    if (nomeLimpo === '') {
      erros.name = 'Digite o nome do restaurante.'
    } else if (nomeLimpo !== (candidato.name ?? '')) {
      mudancas.name = nomeLimpo
    }
    const enderecoLimpo = endereco.trim()
    if (enderecoLimpo === '') {
      if (candidato.address?.trim()) {
        erros.address = naoApaga
      }
    } else if (enderecoLimpo !== (candidato.address ?? '')) {
      mudancas.address = enderecoLimpo
    }
    const bairroLimpo = bairro.trim()
    if (bairroLimpo === '') {
      if (candidato.neighborhood?.trim()) {
        erros.neighborhood = naoApaga
      }
    } else if (bairroLimpo !== (candidato.neighborhood ?? '')) {
      mudancas.neighborhood = bairroLimpo
    }
    if (cep.trim() === '') {
      if (candidato.postalCode?.trim()) {
        erros.postalCode = naoApaga
      }
    } else {
      const erro = erroDoCep(cep)
      const digitos = digitosDoCep(cep)
      if (erro) {
        erros.postalCode = erro
      } else if (digitos !== (candidato.postalCode ?? '')) {
        mudancas.postalCode = digitos
      }
    }
    if (!cidade.cidade) {
      erros.cityId = 'Escolha uma cidade da lista.'
    } else if (cidade.cidade.id !== candidato.city?.id) {
      mudancas.cityId = cidade.cidade.id
    }
    if (tipo === '') {
      erros.cuisineId = 'Escolha o tipo de comida.'
    } else if (Number(tipo) !== candidato.cuisine?.id) {
      mudancas.cuisineId = Number(tipo)
    }
    const lat = lerCoordenada(latitude, 90)
    if (lat === undefined) {
      erros.lat = 'Digite um número de -90 a 90.'
    } else if (lat !== candidato.lat) {
      mudancas.lat = lat
    }
    const lng = lerCoordenada(longitude, 180)
    if (lng === undefined) {
      erros.lng = 'Digite um número de -180 a 180.'
    } else if (lng !== candidato.lng) {
      mudancas.lng = lng
    }
    return { mudancas, erros }
  }

  function focarPrimeiroInvalido(erros: Erros) {
    const primeiro = campos.find((campo) => erros[campo])
    if (!primeiro) {
      return
    }
    if (primeiro === 'cityId') {
      cidadeRef.current?.focus()
    } else if (primeiro === 'cuisineId') {
      tipoRef.current?.focus()
    } else {
      formRef.current?.querySelector<HTMLElement>(`[name="${primeiro}"]`)?.focus()
    }
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (correcao.isPending || ausente) {
      return
    }
    setErroGeral(undefined)
    const { mudancas, erros } = montar()
    setErrosLocais(erros)
    if (Object.keys(erros).length > 0) {
      focarPrimeiroInvalido(erros)
      return
    }
    if (Object.keys(mudancas).length === 0) {
      onSalvo('Nada mudou.')
      return
    }
    correcao.mutate(
      { tipo: 'um', id: candidato.id ?? '', dados: mudancas },
      {
        onSuccess: (resultado) => onSalvo('Local corrigido.', resultado.tipo === 'um' ? resultado.candidato : undefined),
        onError: (erro) => {
          if (erro instanceof ApiError && (erro.status === 404 || erro.status === 409)) {
            setAusente(erro.status === 404 ? 'Este local não existe mais. Atualize a lista.' : 'Este local já não está pendente. Atualize a lista.')
            return
          }
          const doCampo = erroDaApiNoFormulario(erro)
          if (Object.keys(doCampo).length > 0) {
            setErrosDaApi(doCampo)
            focarPrimeiroInvalido(doCampo)
            return
          }
          setErroGeral(mensagemDoErro(erro))
        },
      },
    )
  }

  function erroDe(campo: Campo) {
    return errosLocais[campo] ?? errosDaApi[campo]
  }

  const tipoNaLista = (cozinhas.data ?? []).some((cozinha) => String(cozinha.id) === tipo)
  const textoDoTipoSemLista = tipo === '' || tipoNaLista ? undefined : nomeDoTipoAtual()

  function nomeDoTipoAtual() {
    if (candidato.cuisine && String(candidato.cuisine.id) === tipo) {
      return candidato.cuisine.name
    }
    return cozinhas.isPending ? 'Carregando…' : 'Tipo de comida'
  }

  return (
    <AlertDialog open onOpenChange={(aberto) => !aberto && !correcao.isPending && onFechar(Boolean(ausente))}>
      <AlertDialogContent
        className="max-w-[min(40rem,100%)]"
        onOpenAutoFocus={(evento) => {
          evento.preventDefault()
          nomeRef.current?.focus({ preventScroll: true })
        }}
        onCloseAutoFocus={(evento) => {
          evento.preventDefault()
          onDevolverFoco()
        }}
      >
        <AlertDialogTitle>Corrigir local</AlertDialogTitle>
        <AlertDialogDescription>Preencha só o que precisa mudar. O que não mudar fica como está.</AlertDialogDescription>

        <form ref={formRef} noValidate onSubmit={enviar} className="flex flex-col gap-4">
          <CampoTexto
            ref={nomeRef}
            rotulo="Nome"
            name="name"
            autoComplete="off"
            maxLength={120}
            value={nome}
            onChange={(evento) => mudar(setNome, 'name', normalizarTexto(evento.target.value))}
            erro={erroDe('name')}
          />
          <CampoTexto
            rotulo="Endereço"
            name="address"
            autoComplete="off"
            maxLength={200}
            value={endereco}
            onChange={(evento) => mudar(setEndereco, 'address', normalizarTexto(evento.target.value))}
            erro={erroDe('address')}
          />
          <CampoCep
            rotulo="CEP"
            name="postalCode"
            descricao="Ex.: 77001-234."
            valor={cep}
            onValor={(valor) => mudar(setCep, 'postalCode', valor)}
            erro={erroDe('postalCode')}
          />
          <CampoTexto
            rotulo="Bairro"
            name="neighborhood"
            autoComplete="off"
            autoCapitalize="words"
            maxLength={80}
            value={bairro}
            onChange={(evento) => mudar(setBairro, 'neighborhood', normalizarTexto(evento.target.value))}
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
            <FieldLabel htmlFor={`${candidato.id}-tipo`}>Tipo de comida</FieldLabel>
            {Boolean(erroDasCozinhas) && (
              <ErroDoBloco destinoRef={tipoRef} erro={erroDasCozinhas} carregando={cozinhas.isFetching} onTentarDeNovo={() => void cozinhas.refetch()} />
            )}
            <Select value={tipo} {...abertura} onValueChange={(valor) => mudar(setTipo, 'cuisineId', valor)}>
              <SelectTrigger ref={tipoRef} id={`${candidato.id}-tipo`} aria-invalid={erroDe('cuisineId') ? true : undefined}>
                <SelectValue placeholder={cozinhas.isPending ? 'Carregando…' : 'Escolha'}>{textoDoTipoSemLista}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {(cozinhas.data ?? []).map((cozinha) => (
                  <SelectItem key={cozinha.id} value={String(cozinha.id)}>
                    {cozinha.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError>{erroDe('cuisineId')}</FieldError>
          </Field>
          <CampoTexto
            rotulo="Latitude"
            name="lat"
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            value={latitude}
            onChange={(evento) => mudar(setLatitude, 'lat', evento.target.value)}
            onPaste={(evento) => {
              const par = lerPar(evento.clipboardData.getData('text'))
              if (par) {
                evento.preventDefault()
                setLatitude(par[0])
                setLongitude(par[1])
                limpar('lat')
                limpar('lng')
              }
            }}
            erro={erroDe('lat')}
          />
          <CampoTexto
            rotulo="Longitude"
            name="lng"
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            value={longitude}
            onChange={(evento) => mudar(setLongitude, 'lng', evento.target.value)}
            erro={erroDe('lng')}
          />

          <div ref={rodapeRef} className="flex flex-col gap-3">
            {mensagemDeErro && (
              <Alert role="alert" variant="destructive">
                <CircleAlert aria-hidden="true" />
                <p>{mensagemDeErro}</p>
              </Alert>
            )}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <AlertDialogCancel asChild>
                <Button ref={fecharRef} type="button" variant="outline" disabled={correcao.isPending}>
                  {ausente ? 'Fechar' : 'Cancelar'}
                </Button>
              </AlertDialogCancel>
              {!ausente && (
                <Button type="submit" aria-disabled={correcao.isPending || undefined}>
                  {correcao.isPending && <Spinner />}
                  {correcao.isPending ? 'Salvando…' : 'Salvar'}
                </Button>
              )}
            </div>
          </div>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
