export type ProblemDetail = {
  title?: string
  detail?: string
  status?: number
  errors?: Record<string, string>
}

export class ApiError extends Error {
  readonly status: number
  readonly problem: ProblemDetail
  readonly esperaEmSegundos?: number

  constructor(status: number, problem: ProblemDetail = {}, esperaEmSegundos?: number) {
    super(problem.detail ?? problem.title ?? `Erro ${status} na API`)
    this.name = 'ApiError'
    this.status = status
    this.problem = problem
    this.esperaEmSegundos = esperaEmSegundos
  }
}

function isRecord(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null
}

function lerErros(valor: unknown) {
  if (!isRecord(valor)) {
    return undefined
  }
  const erros = Object.entries(valor).filter((entrada): entrada is [string, string] => typeof entrada[1] === 'string')
  return erros.length > 0 ? Object.fromEntries(erros) : undefined
}

export function lerProblemDetail(corpo: unknown): ProblemDetail {
  if (!isRecord(corpo)) {
    return {}
  }
  return {
    title: typeof corpo.title === 'string' ? corpo.title : undefined,
    detail: typeof corpo.detail === 'string' ? corpo.detail : undefined,
    status: typeof corpo.status === 'number' ? corpo.status : undefined,
    errors: lerErros(corpo.errors),
  }
}

export const mensagemLimite = 'Muitas tentativas em pouco tempo. Espere um pouco e tente de novo.'
export const mensagemSemConexao = 'Não foi possível falar com o servidor. Confira sua conexão e tente de novo.'
export const mensagemGenerica = 'Algo deu errado. Tente de novo.'

export function mensagemDoErro(erro: unknown): string {
  if (!(erro instanceof ApiError)) {
    return erro instanceof TypeError ? mensagemSemConexao : mensagemGenerica
  }
  if (erro.status === 429) {
    return mensagemLimite
  }
  if (erro.status >= 500) {
    return mensagemGenerica
  }
  return erro.problem.detail ?? mensagemGenerica
}

export function errosDosCampos(erro: unknown): Record<string, string> {
  return erro instanceof ApiError ? (erro.problem.errors ?? {}) : {}
}

type Resposta<T> = { data?: T; error?: unknown; response: Response }

function lerEspera(resposta: Response) {
  const cabecalho = typeof resposta.headers?.get === 'function' ? resposta.headers.get('retry-after') : null
  const valor = Number(cabecalho)
  return cabecalho && Number.isFinite(valor) && valor > 0 ? valor : undefined
}

export function dadosOuErro<T>({ data, error, response }: Resposta<T>): T {
  if (!response.ok || data === undefined) {
    throw new ApiError(response.status, lerProblemDetail(error), lerEspera(response))
  }
  return data
}
