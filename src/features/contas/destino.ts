const rotasDeEntrada = ['/entrar', '/cadastro']

export function destinoSeguro(estado: unknown, padrao: string): string {
  const from = typeof estado === 'object' && estado !== null && 'from' in estado ? estado.from : undefined
  if (typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//') || from.startsWith('/\\')) {
    return padrao
  }
  const caminho = from.split(/[?#]/)[0] ?? ''
  return rotasDeEntrada.includes(caminho) ? padrao : from
}
