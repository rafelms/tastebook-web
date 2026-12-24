import { CircleAlert, LoaderCircle } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import type { MudancasPerfil, Perfil } from './api'
import { CampoTexto } from './CampoTexto'
import { CidadeCombobox } from './CidadeCombobox'
import { CorAvatarPicker } from './CorAvatarPicker'
import { errosDoPerfil, type CampoDoPerfil, type ErrosDoPerfil } from './errosDoPerfil'
import { useEditarPerfil } from './hooks'
import { useCampoCidade, type CampoCidade } from './useCampoCidade'
import { erroCidadePendente, erroDoNome, nomeMaximo, normalizarTexto } from './validacao'

const removerCidade = 0

type EditarPerfilFormProps = {
  perfil: Perfil
  onCancelar: () => void
  onSalvo: () => void
}

function mudancasDo(perfil: Perfil, nome: string, cidade: CampoCidade, cor: number): MudancasPerfil {
  const mudancas: MudancasPerfil = {}
  if (nome.trim() !== perfil.displayName) {
    mudancas.displayName = nome.trim()
  }
  if ((cidade.cidade?.id ?? null) !== (perfil.city?.id ?? null)) {
    mudancas.cityId = cidade.cidade?.id ?? removerCidade
  }
  if (cor !== (perfil.avatarColor ?? 0)) {
    mudancas.avatarColor = cor
  }
  return mudancas
}

export function EditarPerfilForm({ perfil, onCancelar, onSalvo }: EditarPerfilFormProps) {
  const [nome, setNome] = useState(perfil.displayName ?? '')
  const [cor, setCor] = useState(perfil.avatarColor ?? 0)
  const cidade = useCampoCidade(perfil.city ?? null)
  const [tentouEnviar, setTentouEnviar] = useState(false)
  const [errosServidor, setErrosServidor] = useState<ErrosDoPerfil>({ campos: {} })
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const nomeRef = useRef<HTMLInputElement>(null)
  const cidadeRef = useRef<HTMLInputElement>(null)
  const editar = useEditarPerfil()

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
    setTentouEnviar(true)
    if (errosLocais.displayName) {
      nomeRef.current?.focus()
      return
    }
    if (errosLocais.cidade) {
      cidadeRef.current?.focus()
      return
    }
    const mudancas = mudancasDo(perfil, nome, cidade, cor)
    if (Object.keys(mudancas).length === 0) {
      onCancelar()
      return
    }
    editar.mutate(mudancas, {
      onSuccess: onSalvo,
      onError: (erro) => setErrosServidor(errosDoPerfil(erro)),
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
          <CidadeCombobox
            inputRef={cidadeRef}
            campo={{
              ...cidade,
              escolher: (nova) => {
                cidade.escolher(nova)
                limparErroDoServidor('cidade')
              },
              digitar: (texto) => {
                cidade.digitar(texto)
                limparErroDoServidor('cidade')
              },
            }}
            descricao="Opcional. Apague o texto para tirar a cidade do perfil."
            erro={erroDe('cidade')}
          />
          <CorAvatarPicker valor={cor} onChange={setCor} nome={nome} erro={errosServidor.campos.avatarColor} />

          {errosServidor.geral && (
            <Alert role="alert" variant="destructive">
              <CircleAlert aria-hidden="true" />
              <p>{errosServidor.geral}</p>
            </Alert>
          )}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onCancelar} disabled={editar.isPending}>
              Cancelar
            </Button>
            <Button type="submit" disabled={editar.isPending}>
              {editar.isPending && <LoaderCircle aria-hidden="true" className="animate-spin" />}
              {editar.isPending ? 'Salvando…' : 'Salvar'}
            </Button>
          </div>
        </form>
      </section>
    </Card>
  )
}
