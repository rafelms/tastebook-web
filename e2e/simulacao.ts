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
