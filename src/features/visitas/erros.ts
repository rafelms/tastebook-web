import { ApiError, errosDosCampos, mensagemDoErro } from '@/lib/apiError'

export type ErrosDoServidor = {
  geral?: string
  incerto?: boolean
  restaurante?: string
  estrelas?: string
  comentario?: string
  pratos: Record<number, { nome?: string; nota?: string }>
}

export const semErros: ErrosDoServidor = { pratos: {} }

export const mensagemIncerta =
  'Não deu para confirmar se a visita foi publicada. Confira na página do restaurante antes de tentar de novo.'
export const mensagemLimiteDeVisitas = 'Você chegou ao limite de 10 visitas por hora. Espere um pouco e tente de novo.'
export const mensagemDeLogin =
  'Não foi possível confirmar seu login. Tente de novo; se continuar, saia da conta e entre outra vez.'

const camposSimples: Record<string, 'restaurante' | 'estrelas' | 'comentario'> = {
  restaurantId: 'restaurante',
  stars: 'estrelas',
  comment: 'comentario',
}

export const envioIncerto: ErrosDoServidor = { geral: mensagemIncerta, incerto: true, pratos: {} }

export function ficouSemConfirmacao(erro: unknown) {
  return !(erro instanceof ApiError) || erro.status >= 500
}

export function lerErrosDaVisita(erro: unknown, linhasEnviadas: number[]): ErrosDoServidor {
  if (!(erro instanceof ApiError) || ficouSemConfirmacao(erro)) {
    return envioIncerto
  }
  if (erro.status === 429) {
    return { geral: mensagemLimiteDeVisitas, pratos: {} }
  }
  if (erro.status === 401) {
    return { geral: mensagemDeLogin, pratos: {} }
  }
  const campos = Object.entries(errosDosCampos(erro))
  if (campos.length === 0) {
    return { geral: mensagemDoErro(erro), pratos: {} }
  }
  const lidos: ErrosDoServidor = { pratos: {} }
  const outros: string[] = []
  for (const [campo, mensagem] of campos) {
    const prato = /^dishes\[(\d+)\]\.(name|score)$/.exec(campo)
    const linha = prato ? linhasEnviadas[Number(prato[1])] : undefined
    const simples = camposSimples[campo]
    if (prato && linha !== undefined) {
      lidos.pratos[linha] = { ...lidos.pratos[linha], [prato[2] === 'name' ? 'nome' : 'nota']: mensagem }
    } else if (simples) {
      lidos[simples] = mensagem
    } else {
      outros.push(mensagem)
    }
  }
  if (outros.length > 0) {
    lidos.geral = outros.join(' ')
  }
  return lidos
}
