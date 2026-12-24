export const usuarioMaximo = 30
export const nomeMaximo = 60
export const senhaMinima = 8
export const senhaMaxima = 72
export const emailMaximo = 254

const padraoUsuario = /^[a-z0-9_.]{3,30}$/
const padraoEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function normalizarUsuario(texto: string) {
  return texto.replace(/^@/, '').replace(/\s/g, '').toLowerCase()
}

export function normalizarTexto(texto: string) {
  return texto.replace(/\r\n|[\t\n\r]/g, ' ')
}

export function usuarioValido(usuario: string) {
  return padraoUsuario.test(usuario)
}

export function erroDoUsuario(usuario: string) {
  if (!usuario) {
    return 'Escolha um @usuário.'
  }
  if (!usuarioValido(usuario)) {
    return 'Use de 3 a 30 caracteres: letras minúsculas, números, _ e ponto.'
  }
  return undefined
}

export function erroDoNome(nome: string) {
  const limpo = nome.trim()
  if (!limpo) {
    return 'Digite seu nome.'
  }
  if (limpo.length > nomeMaximo) {
    return `O nome pode ter no máximo ${nomeMaximo} caracteres.`
  }
  return undefined
}

export function erroDoEmail(email: string) {
  const limpo = email.trim()
  if (!limpo) {
    return 'Digite seu e-mail.'
  }
  if (limpo.length > emailMaximo || !padraoEmail.test(limpo)) {
    return 'Digite um e-mail válido, como nome@exemplo.com.'
  }
  return undefined
}

export function erroDaSenha(senha: string, criandoConta: boolean) {
  if (!senha) {
    return 'Digite sua senha.'
  }
  if (criandoConta && senha.length < senhaMinima) {
    return `A senha precisa ter pelo menos ${senhaMinima} caracteres.`
  }
  if (senha.length > senhaMaxima) {
    return `A senha pode ter no máximo ${senhaMaxima} caracteres.`
  }
  return undefined
}

export const erroCidadePendente = 'Escolha uma cidade da lista ou apague o texto.'
