import { ApiError, errosDosCampos, mensagemDoErro } from '@/lib/apiError'

export type CampoDoPerfil = 'username' | 'displayName' | 'cidade' | 'avatarColor'

export type ErrosDoPerfil = {
  campos: Partial<Record<CampoDoPerfil, string>>
  geral?: string
}

const campoDaApi: Record<string, CampoDoPerfil> = {
  username: 'username',
  displayName: 'displayName',
  cityId: 'cidade',
  avatarColor: 'avatarColor',
}

function camposDaValidacao(erro: unknown) {
  const campos: ErrosDoPerfil['campos'] = {}
  Object.entries(errosDosCampos(erro)).forEach(([nome, mensagem]) => {
    const campo = campoDaApi[nome]
    if (campo) {
      campos[campo] = mensagem
    }
  })
  return campos
}

function campoDoStatus(erro: ApiError): CampoDoPerfil | undefined {
  if (erro.status === 422) {
    return 'cidade'
  }
  if (erro.status === 409 && erro.problem.detail?.includes('@usuário')) {
    return 'username'
  }
  return undefined
}

export function errosDoPerfil(erro: unknown): ErrosDoPerfil {
  const campos = camposDaValidacao(erro)
  if (Object.keys(campos).length > 0) {
    return { campos }
  }
  const campo = erro instanceof ApiError ? campoDoStatus(erro) : undefined
  if (campo) {
    return { campos: { [campo]: mensagemDoErro(erro) } }
  }
  return { campos: {}, geral: mensagemDoErro(erro) }
}
