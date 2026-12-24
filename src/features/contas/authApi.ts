import { isAuthError } from '@supabase/supabase-js'
import { mensagemGenerica, mensagemLimite, mensagemSemConexao } from '@/lib/apiError'
import { apagarEnvios } from '@/lib/enviosSemConfirmacao'
import { apagarRascunho } from '@/lib/rascunhoDaVisita'
import { supabase } from '@/lib/supabase'

export async function entrar(email: string, senha: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
  if (error) {
    throw error
  }
}

export async function criarConta(email: string, senha: string) {
  const { error } = await supabase.auth.signUp({
    email,
    password: senha,
    options: { emailRedirectTo: window.location.origin },
  })
  if (error) {
    throw error
  }
}

const chaveDeTeste = 'tastebook:teste-do-armazenamento'
const mensagemArmazenamentoBloqueado =
  'O navegador está bloqueando o armazenamento deste site, e o login com o Google precisa dele. Libere o armazenamento ou entre com e-mail e senha.'

class ArmazenamentoBloqueadoError extends Error {}

function exigirArmazenamento() {
  try {
    window.localStorage.setItem(chaveDeTeste, chaveDeTeste)
    window.localStorage.removeItem(chaveDeTeste)
  } catch {
    throw new ArmazenamentoBloqueadoError()
  }
}

export async function entrarComGoogle() {
  exigirArmazenamento()
  if (!navigator.onLine) {
    throw new TypeError('sem conexão')
  }
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${window.location.origin}/entrar` },
  })
  if (error) {
    throw error
  }
}

function esquecerAVisita() {
  apagarRascunho()
  apagarEnvios()
}

export async function sair() {
  const { error } = await supabase.auth.signOut({ scope: 'local' })
  if (!error) {
    esquecerAVisita()
    return
  }
  const { data } = await supabase.auth.getSession()
  if (!data.session) {
    esquecerAVisita()
  }
  throw error
}

const mensagensPorCodigo: Record<string, string> = {
  invalid_credentials: 'E-mail ou senha incorretos. Confira e tente de novo.',
  email_not_confirmed: 'Confirme seu e-mail antes de entrar. O link está na mensagem que enviamos para você.',
  user_already_exists: 'Já existe uma conta com esse e-mail. Tente entrar.',
  email_exists: 'Já existe uma conta com esse e-mail. Tente entrar.',
  weak_password: 'Essa senha é fraca demais. Use uma mais longa, misturando letras, números e símbolos.',
  over_request_rate_limit: mensagemLimite,
  over_email_send_rate_limit: mensagemLimite,
  email_address_invalid: 'Esse e-mail não foi aceito. Confira se ele está certo.',
  signup_disabled: 'A criação de contas está fechada no momento.',
}

export function mensagemDoErroDeLogin(erro: unknown): string {
  if (erro instanceof ArmazenamentoBloqueadoError) {
    return mensagemArmazenamentoBloqueado
  }
  if (!isAuthError(erro)) {
    return erro instanceof TypeError ? mensagemSemConexao : mensagemGenerica
  }
  if (erro.code && mensagensPorCodigo[erro.code]) {
    return mensagensPorCodigo[erro.code] ?? mensagemGenerica
  }
  if (erro.status === 429) {
    return mensagemLimite
  }
  if (erro.name === 'AuthRetryableFetchError' || erro.status === 0) {
    return mensagemSemConexao
  }
  return mensagemGenerica
}
