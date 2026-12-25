import type { Page, Route } from '@playwright/test'

export const apiUrl = 'http://127.0.0.1:8080'
export const supabaseUrl = 'http://127.0.0.1:54321'

const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET, POST, PATCH, OPTIONS',
}

export const perfilDaAna = {
  username: 'ana.silva',
  displayName: 'Ana Silva',
  city: { id: 1721000, name: 'Palmas', state: 'TO' },
  avatarColor: 3,
  followersCount: 12,
  followingCount: 8,
}

export async function responder(route: Route, status: number, corpo?: unknown) {
  if (route.request().method() === 'OPTIONS') {
    await route.fulfill({ status: 204, headers: cors })
    return
  }
  await route.fulfill({
    status,
    headers: { ...cors, 'content-type': status >= 400 ? 'application/problem+json' : 'application/json' },
    body: corpo === undefined ? '' : JSON.stringify(corpo),
  })
}

export function sessaoFalsa() {
  const agora = Math.floor(Date.now() / 1000)
  return {
    access_token: 'token-de-teste',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: agora + 3600,
    refresh_token: 'refresh-de-teste',
    user: {
      id: '00000000-0000-4000-8000-000000000001',
      aud: 'authenticated',
      role: 'authenticated',
      email: 'ana@exemplo.com',
      app_metadata: { provider: 'email' },
      user_metadata: {},
      created_at: new Date().toISOString(),
    },
  }
}

export async function simularLogin(page: Page) {
  await page.route(`${supabaseUrl}/auth/v1/token**`, (route) => responder(route, 200, sessaoFalsa()))
}

export const visitaDoFeed = {
  id: 'feed-1',
  author: { username: 'leo', displayName: 'Léo do Feed', avatarColor: 2 },
  restaurant: { id: 'feed-r1', name: 'Casa do Feed', neighborhood: 'Centro' },
  stars: 4,
  comment: 'Volto logo.',
  dishes: [{ id: 'feed-p1', name: 'Arroz com pequi', score: 90 }],
  createdAt: new Date().toISOString(),
}

export async function simularMeuPerfil(page: Page, perfil: unknown = perfilDaAna) {
  await page.route(`${apiUrl}/api/feed**`, (route) => responder(route, 200, { items: [visitaDoFeed] }))
  await page.route(`${apiUrl}/api/me`, (route) =>
    perfil ? responder(route, 200, perfil) : responder(route, 404, { status: 404, detail: 'Perfil ainda não cadastrado' }),
  )
}

export async function entrar(page: Page) {
  await page.getByLabel('E-mail').fill('ana@exemplo.com')
  await page.getByLabel('Senha', { exact: true }).fill('segredo123')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
}

export async function bloquearArmazenamento(page: Page, nomes: string[]) {
  await page.addInitScript((bloqueados) => {
    bloqueados.forEach((nome) =>
      Object.defineProperty(window, nome, {
        get() {
          throw new DOMException('bloqueado', 'SecurityError')
        },
      }),
    )
  }, nomes)
}

export async function focoCoberto(page: Page) {
  return page.evaluate(() => {
    const alvo = document.activeElement
    if (!alvo || alvo === document.body || alvo.closest('nav')) {
      return null
    }
    const anel = 5
    const caixa = (alvo instanceof HTMLInputElement && alvo.type === 'radio' ? (alvo.labels?.[0] ?? alvo) : alvo).getBoundingClientRect()
    const barra = Array.from(document.querySelectorAll('nav[aria-label="Principal"] ul'))
      .map((lista) => lista.getBoundingClientRect())
      .find((retangulo) => retangulo.height > 0 && retangulo.bottom > innerHeight - 40)
    const acao = Array.from(document.querySelectorAll('[data-acao-fixa]')).find(
      (fixa) => getComputedStyle(fixa).position === 'fixed' && !fixa.contains(alvo),
    )
    const limite = Math.min(barra?.top ?? innerHeight, acao?.getBoundingClientRect().top ?? innerHeight)
    const teto = Math.max(0, ...Array.from(document.querySelectorAll('[data-aviso-fixo]'), (fixo) => fixo.getBoundingClientRect().bottom))
    const voltar = document.querySelector('[data-voltar-fixo]')
    const doVoltar = voltar && voltar !== alvo && getComputedStyle(voltar).position === 'fixed' ? voltar.getBoundingClientRect() : undefined
    const sobOVoltar =
      doVoltar !== undefined &&
      caixa.left < doVoltar.right &&
      caixa.top - anel < doVoltar.bottom - 0.5 &&
      caixa.bottom > doVoltar.top &&
      !alvo.contains(
        document.elementFromPoint(
          (Math.max(caixa.left, doVoltar.left) + Math.min(caixa.right, doVoltar.right)) / 2,
          (Math.max(caixa.top, doVoltar.top) + Math.min(caixa.bottom, doVoltar.bottom)) / 2,
        ),
      )
    const coberto = sobOVoltar || caixa.bottom + anel > limite + 0.5 || caixa.top - anel < teto - 0.5
    return coberto ? `${alvo.getAttribute('aria-label') ?? alvo.getAttribute('name') ?? alvo.textContent}: ${Math.round(caixa.top)}-${Math.round(caixa.bottom)} de ${Math.round(teto)}-${Math.round(limite)}` : null
  })
}
