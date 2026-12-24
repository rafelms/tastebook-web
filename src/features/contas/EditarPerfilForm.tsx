import { CircleAlert, LoaderCircle, MapPin } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { CampoTexto } from '@/components/ui/campo-texto'
import { Combobox } from '@/components/ui/combobox'
import { maximoDeLetras, useCampoCidade } from '@/lib/cidades'
import { focarCampo, useManterVisivel } from '@/lib/foco'
import { normalizarTexto } from '@/lib/texto'
import { Card } from '@/components/ui/card'
import type { MudancasPerfil, Perfil } from './api'
import { CorAvatarPicker } from './CorAvatarPicker'
import { errosDoPerfil, type CampoDoPerfil, type ErrosDoPerfil } from './errosDoPerfil'
import { useEditarPerfil } from './hooks'
import { erroCidadePendente, erroDoNome, nomeMaximo } from './validacao'

const removerCidade = 0

type EditarPerfilFormProps = {
  perfil: Perfil
  onCancelar: () => void
  onSalvo: () => void
}

function mudancasDo(perfil: Perfil, nome: string, cidadeId: number | undefined, cor: number): MudancasPerfil {
  const mudancas: MudancasPerfil = {}
  if (nome.trim() !== perfil.displayName) {
    mudancas.displayName = nome.trim()
  }
  if ((cidadeId ?? null) !== (perfil.city?.id ?? null)) {
    mudancas.cityId = cidadeId ?? removerCidade
  }
  if (cor !== (perfil.avatarColor ?? 0)) {
    mudancas.avatarColor = cor
  }
  return mudancas
}

export function EditarPerfilForm({ perfil, onCancelar, onSalvo }: EditarPerfilFormProps) {
  const [nome, setNome] = useState(perfil.displayName ?? '')
  const [cor, setCor] = useState(perfil.avatarColor ?? 0)
  const cidade = useCampoCidade(perfil.city ?? null, () => limparErroDoServidor('cidade'))
  const [tentouEnviar, setTentouEnviar] = useState(false)
  const [errosServidor, setErrosServidor] = useState<ErrosDoPerfil>({ campos: {} })
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const nomeRef = useRef<HTMLInputElement>(null)
  const cidadeRef = useRef<HTMLInputElement>(null)
  const botaoRef = useRef<HTMLButtonElement>(null)
  const avisoRef = useRef<HTMLDivElement>(null)
  const editar = useEditarPerfil()
  useManterVisivel(botaoRef, Boolean(errosServidor.geral), errosServidor, avisoRef)

  useEffect(() => {
    tituloRef.current?.focus()
  }, [])

  const errosLocais = {
    displayName: erroDoNome(nome),
    cidade: cidade.pendente ? erroCidadePendente : undefined,
  }

  function erroDe(campo: Exclude<CampoDoPerfil, 'username' | 'avatarColor'>) {
    return (tentouEnviar ? errosLocais[campo] : undefined) ?? errosServidor.campos[campo]
  }

  function limparErroDoServidor(campo: CampoDoPerfil) {
    setErrosServidor((atual) => ({ campos: { ...atual.campos, [campo]: undefined } }))
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (editar.isPending) {
      return
    }
    setTentouEnviar(true)
    if (errosLocais.displayName) {
      focarCampo(nomeRef.current)
      return
    }
    if (errosLocais.cidade) {
      focarCampo(cidadeRef.current)
      return
    }
    const mudancas = mudancasDo(perfil, nome, cidade.cidade?.id, cor)
    if (Object.keys(mudancas).length === 0) {
      onCancelar()
      return
    }
    editar.mutate(mudancas, {
      onSuccess: onSalvo,
      onError: (erro) => {
        const erros = errosDoPerfil(erro)
        setErrosServidor(erros)
        if (erros.campos.displayName) {
          focarCampo(nomeRef.current)
        } else if (erros.campos.cidade) {
          focarCampo(cidadeRef.current)
        }
      },
    })
  }

  return (
    <Card asChild>
      <section aria-labelledby="editar-perfil-titulo" className="p-6">
        <h2 id="editar-perfil-titulo" ref={tituloRef} tabIndex={-1} className="mb-6 text-xl font-bold">
          Editar perfil
        </h2>
        <form noValidate onSubmit={enviar} className="flex flex-col gap-6">
          <CampoTexto
            ref={nomeRef}
            rotulo="Nome"
            autoComplete="name"
            autoCapitalize="words"
            maxLength={nomeMaximo}
            value={nome}
            onChange={(evento) => {
              setNome(normalizarTexto(evento.target.value))
              limparErroDoServidor('displayName')
            }}
            erro={erroDe('displayName')}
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
            descricao="Opcional. Apague o texto para tirar a cidade do perfil."
            erro={erroDe('cidade')}
          />

          <CorAvatarPicker valor={cor} onChange={setCor} nome={nome} erro={errosServidor.campos.avatarColor} />

          {errosServidor.geral && (
            <Alert ref={avisoRef} className="scroll-my-2" role="alert" variant="destructive">
              <CircleAlert aria-hidden="true" />
              <p>{errosServidor.geral}</p>
            </Alert>
          )}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onCancelar} disabled={editar.isPending}>
              Cancelar
            </Button>
            <Button ref={botaoRef} className="scroll-mb-2" type="submit" aria-disabled={editar.isPending || undefined}>
              {editar.isPending && <LoaderCircle aria-hidden="true" className="animate-spin" />}
              {editar.isPending ? 'Salvando…' : 'Salvar'}
            </Button>
          </div>
        </form>
      </section>
    </Card>
  )
}
