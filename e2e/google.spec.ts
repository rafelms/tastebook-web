import { expect, test, type Page } from '@playwright/test'
import { bloquearArmazenamento, entrar, responder, sessaoFalsa, simularLogin, simularMeuPerfil, supabaseUrl } from './simulacao.ts'

const falhaNoRetorno = 'Não foi possível entrar com o Google. Tente de novo.'

async function simularGoogle(page: Page, voltas: Record<string, string>[]) {
  const idas: string[] = []
  await page.route(`${supabaseUrl}/auth/v1/authorize**`, async (route) => {
    const volta = new URL(new URL(route.request().url()).searchParams.get('redirect_to') ?? '')
    Object.entries(voltas[Math.min(idas.length, voltas.length - 1)] ?? {}).forEach(([nome, valor]) =>
      volta.searchParams.set(nome, valor),
    )
    idas.push(volta.href)
    await route.fulfill({ contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(volta.href)})</script>` })
  })
  return idas
}

const continuarComGoogle = (page: Page) => page.getByRole('button', { name: 'Continuar com Google' }).click()

test('comes back from Google to the requested page without a warning', async ({ page }) => {
  await simularMeuPerfil(page)
  await simularGoogle(page, [{ code: 'abc' }])
  let liberar = () => {}
  const espera = new Promise<void>((resolver) => (liberar = resolver))
  await page.route(`${supabaseUrl}/auth/v1/token**`, async (route) => {
    if (route.request().method() === 'POST') {
      await espera
    }
    await responder(route, 200, sessaoFalsa())
  })
  await page.goto('/perfil')
  await expect(page).toHaveURL('/entrar')

  const pedidoDaSessao = page.waitForRequest((pedido) => pedido.url().includes('/auth/v1/token') && pedido.method() === 'POST')
  await continuarComGoogle(page)
  await pedidoDaSessao
  await expect(page.getByRole('alert')).toHaveCount(0)
  liberar()

  await expect(page).toHaveURL('/perfil')
})

test('gives the draft of the new visit back after signing in with Google', async ({ page }) => {
  await simularLogin(page)
  await simularMeuPerfil(page)
  await simularGoogle(page, [{ code: 'abc' }])
  await page.route(/\/api\/restaurants\//, (route) => responder(route, 200, { id: 'r1', name: 'Cantina Aurora' }))
  await page.addInitScript((rascunho) => localStorage.setItem('tastebook:rascunho-da-visita', rascunho), JSON.stringify({
    id: 'x',
    usuario: sessaoFalsa().user.id,
    entrada: 'default',
    salvoEm: Date.now(),
    semConfirmacao: null,
    restaurante: { id: 'r1', nome: 'Cantina Aurora' },
    estrelas: 5,
    pratos: [{ nome: 'Lasanha', nota: '9' }],
    comentario: 'Antes do Google.',
  }))
  await page.goto('/nova-visita')
  await expect(page).toHaveURL('/entrar')

  await continuarComGoogle(page)

  await expect(page).toHaveURL('/nova-visita')
  await expect(page.getByRole('textbox', { name: 'Como foi a experiência?' })).toHaveValue('Antes do Google.')
  await expect(page.getByRole('button', { name: 'Começar de novo' })).toBeVisible()
})

test('keeps the requested page when the person cancels and tries again', async ({ page }) => {
  await simularLogin(page)
  await simularMeuPerfil(page)
  await simularGoogle(page, [{ error: 'access_denied' }, { code: 'abc' }])
  await page.goto('/perfil')

  await continuarComGoogle(page)
  await expect(page.getByRole('alert')).toContainText('O login com o Google foi cancelado')
  await continuarComGoogle(page)

  await expect(page).toHaveURL('/perfil')
})

test('warns when the code cannot be confirmed and keeps the requested page', async ({ page }) => {
  await simularMeuPerfil(page)
  await simularGoogle(page, [{ code: 'abc' }])
  let tentativas = 0
  await page.route(`${supabaseUrl}/auth/v1/token**`, async (route) => {
    if (route.request().method() === 'POST' && ++tentativas === 1) {
      await responder(route, 400, { code: 'flow_state_expired', error_code: 'flow_state_expired', msg: 'expired' })
      return
    }
    await responder(route, 200, sessaoFalsa())
  })
  await page.goto('/perfil')

  await continuarComGoogle(page)
  await expect(page.getByRole('alert')).toContainText(falhaNoRetorno)
  await continuarComGoogle(page)

  await expect(page).toHaveURL('/perfil')
})

test('warns when a code arrives in a browser that did not start the sign in', async ({ page }) => {
  await page.goto('/entrar?code=abc')

  await expect(page.getByRole('alert')).toContainText(falhaNoRetorno)
})

test('signs in by e-mail and reaches Google with sessionStorage blocked', async ({ page }) => {
  await bloquearArmazenamento(page, ['sessionStorage'])
  await simularLogin(page)
  await simularMeuPerfil(page)
  const idas = await simularGoogle(page, [{ error: 'access_denied' }])
  await page.goto('/entrar')

  await continuarComGoogle(page)
  await expect(page.getByRole('alert')).toContainText('cancelado')
  expect(idas).toHaveLength(1)

  await entrar(page)
  await expect(page.getByRole('heading', { level: 1, name: 'O que vamos provar hoje?' })).toBeVisible()
})

test('signs in by e-mail and explains Google with all storage blocked', async ({ page }) => {
  await bloquearArmazenamento(page, ['sessionStorage', 'localStorage'])
  await simularLogin(page)
  await simularMeuPerfil(page)
  const idas = await simularGoogle(page, [{ code: 'abc' }])
  await page.goto('/entrar')

  await continuarComGoogle(page)
  await expect(page.getByRole('alert')).toContainText('bloqueando o armazenamento')
  expect(idas).toHaveLength(0)

  await entrar(page)
  await expect(page.getByRole('heading', { level: 1, name: 'O que vamos provar hoje?' })).toBeVisible()
})
