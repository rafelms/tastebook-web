import { Check, CircleAlert, LoaderCircle, MapPin } from 'lucide-react'
import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { CampoTexto } from '@/components/ui/campo-texto'
import { Combobox } from '@/components/ui/combobox'
import { maximoDeLetras, useCampoCidade } from '@/lib/cidades'
import { focarCampo, useManterVisivel } from '@/lib/foco'
import { normalizarTexto } from '@/lib/texto'
import { useDebouncedValue } from '@/lib/useDebouncedValue'
import { CorAvatarPicker } from './CorAvatarPicker'
import { errosDoPerfil, type CampoDoPerfil, type ErrosDoPerfil } from './errosDoPerfil'
import { useCriarPerfil, useDisponibilidadeUsuario } from './hooks'
import { erroCidadePendente, erroDoNome, erroDoUsuario, nomeMaximo, normalizarUsuario, usuarioMaximo, usuarioValido } from './validacao'

function useStatusDoUsuario(usuario: string) {
  const atrasado = useDebouncedValue(usuario, 400)
  const valido = usuarioValido(usuario)
  const disponibilidade = useDisponibilidadeUsuario(atrasado, valido && atrasado === usuario)
  const verificando = valido && (atrasado !== usuario || disponibilidade.isFetching)

  let status: ReactNode = ''
  let ocupado = false
  if (verificando) {
    status = <span className="text-muted-foreground">Verificando se @{usuario} está livre…</span>
  } else if (valido && disponibilidade.data === true) {
    status = (
      <span className="inline-flex items-center gap-1 font-medium text-sage-text">
        <Check aria-hidden="true" className="size-4" />@{usuario} está livre.
      </span>
    )
  } else if (valido && disponibilidade.data === false) {
    ocupado = true
  }
  return { status, ocupado }
}

export function CadastroForm() {
  const [usuario, setUsuario] = useState('')
  const [nome, setNome] = useState('')
  const [cor, setCor] = useState(0)
  const cidade = useCampoCidade(null, () => limparErroDoServidor('cidade'))
  const [tocados, setTocados] = useState({ usuario: false, nome: false })
  const [tentouEnviar, setTentouEnviar] = useState(false)
  const [errosServidor, setErrosServidor] = useState<ErrosDoPerfil>({ campos: {} })
  const usuarioRef = useRef<HTMLInputElement>(null)
  const nomeRef = useRef<HTMLInputElement>(null)
  const cidadeRef = useRef<HTMLInputElement>(null)
  const botaoRef = useRef<HTMLButtonElement>(null)
  const avisoRef = useRef<HTMLDivElement>(null)
  const criar = useCriarPerfil()
  useManterVisivel(botaoRef, Boolean(errosServidor.geral), errosServidor, avisoRef)
  const { status: statusDoUsuario, ocupado } = useStatusDoUsuario(usuario)

  const errosLocais = {
    username: erroDoUsuario(usuario) ?? (ocupado ? 'Esse @usuário já está em uso. Tente outro.' : undefined),
    displayName: erroDoNome(nome),
    cidade: cidade.pendente ? erroCidadePendente : undefined,
  }

  function limparErroDoServidor(campo: CampoDoPerfil) {
    setErrosServidor((atual) => ({ campos: { ...atual.campos, [campo]: undefined } }))
  }

  function erroDe(campo: CampoDoPerfil, tocado: boolean) {
    const local = campo === 'avatarColor' ? undefined : errosLocais[campo]
    const mostrarLocal = tentouEnviar || tocado || (campo === 'username' && ocupado)
    return (mostrarLocal ? local : undefined) ?? errosServidor.campos[campo]
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (criar.isPending) {
      return
    }
    setTentouEnviar(true)
    if (errosLocais.username) {
      focarCampo(usuarioRef.current)
      return
    }
    if (errosLocais.displayName) {
      focarCampo(nomeRef.current)
      return
    }
    if (errosLocais.cidade) {
      focarCampo(cidadeRef.current)
      return
    }
    criar.mutate(
      { username: usuario, displayName: nome.trim(), cityId: cidade.cidade?.id, avatarColor: cor },
      {
        onError: (erro) => {
          const erros = errosDoPerfil(erro)
          setErrosServidor(erros)
          if (erros.campos.username) {
            focarCampo(usuarioRef.current)
          } else if (erros.campos.displayName) {
            focarCampo(nomeRef.current)
          } else if (erros.campos.cidade) {
            focarCampo(cidadeRef.current)
          }
        },
      },
    )
  }

  return (
    <form noValidate onSubmit={enviar} className="flex flex-col gap-6">
      <CampoTexto
        ref={usuarioRef}
        rotulo="@usuário"
        descricao="De 3 a 30 caracteres: letras minúsculas, números, _ e ponto. Não dá para trocar depois."
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={usuarioMaximo}
        className="pl-10"
        inicio={
          <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 text-muted-foreground">
            @
          </span>
        }
        value={usuario}
        onChange={(evento) => {
          setUsuario(normalizarUsuario(evento.target.value))
          limparErroDoServidor('username')
        }}
        onBlur={() => setTocados((atual) => ({ ...atual, usuario: true }))}
        status={statusDoUsuario}
        erro={erroDe('username', tocados.usuario)}
      />

      <CampoTexto
        ref={nomeRef}
        rotulo="Nome"
        descricao="Como você quer aparecer para as outras pessoas."
        autoComplete="name"
        autoCapitalize="words"
        maxLength={nomeMaximo}
        value={nome}
        onChange={(evento) => {
          setNome(normalizarTexto(evento.target.value))
          limparErroDoServidor('displayName')
        }}
        onBlur={() => setTocados((atual) => ({ ...atual, nome: true }))}
        erro={erroDe('displayName', tocados.nome)}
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
        descricao="Opcional. Ajuda a achar restaurantes perto de você."
        erro={erroDe('cidade', false)}
      />

      <CorAvatarPicker valor={cor} onChange={setCor} nome={nome} erro={errosServidor.campos.avatarColor} />

      {errosServidor.geral && (
        <Alert ref={avisoRef} className="scroll-my-2" role="alert" variant="destructive">
          <CircleAlert aria-hidden="true" />
          <p>{errosServidor.geral}</p>
        </Alert>
      )}

      <Button ref={botaoRef} className="scroll-mb-2" type="submit" size="lg" aria-disabled={criar.isPending || undefined}>
        {criar.isPending && <LoaderCircle aria-hidden="true" className="animate-spin" />}
        {criar.isPending ? 'Criando perfil…' : 'Criar perfil'}
      </Button>
    </form>
  )
}
