const rotasDeEntrada = ['/entrar', '/cadastro']
const chaveDoDestino = 'tastebook:destino-apos-login'

export function destinoSeguro(estado: unknown, padrao: string): string {
  const from = typeof estado === 'object' && estado !== null && 'from' in estado ? estado.from : undefined
  if (typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//') || from.startsWith('/\\')) {
    return padrao
  }
  const caminho = from.split(/[?#]/)[0] ?? ''
  return rotasDeEntrada.includes(caminho) ? padrao : from
}

export function guardarDestino(destino: string) {
  sessionStorage.setItem(chaveDoDestino, destino)
}

export function destinoAposLogin(estado: unknown, padrao: string): string {
  const guardado = sessionStorage.getItem(chaveDoDestino)
  const origem = destinoSeguro(estado, '')
  if (origem) {
    return origem
  }
  return destinoSeguro({ from: guardado }, padrao)
}

export function esquecerDestino() {
  sessionStorage.removeItem(chaveDoDestino)
}
