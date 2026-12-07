import { expect, test } from '@playwright/test'
import { apiUrl, entrar, perfilDaAna, responder, simularLogin, simularMeuPerfil, supabaseUrl } from './simulacao.ts'

test('home page sends a logged out person to sign in', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Tastebook')
  await expect(page).toHaveURL('/entrar')
  await expect(page.getByRole('heading', { level: 1, name: 'Bom te ver de novo' })).toBeVisible()
})

test('profile page sends a logged out person to sign in', async ({ page }) => {
  await page.goto('/perfil')
  await expect(page).toHaveURL('/entrar')
})

test('sign in form shows field errors and the Supabase error', async ({ page }) => {
  await page.route(`${supabaseUrl}/auth/v1/token**`, (route) =>
    responder(route, 400, { code: 'invalid_credentials', error_code: 'invalid_credentials', msg: 'Invalid login credentials' }),
  )
  await page.goto('/entrar')

  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.getByText('Digite seu e-mail.')).toBeVisible()
  await expect(page.getByLabel('E-mail')).toBeFocused()

  await entrar(page)
  await expect(page.getByRole('alert')).toContainText('E-mail ou senha incorretos.')
})

test('creating an account asks to check the inbox', async ({ page }) => {
  await page.route(`${supabaseUrl}/auth/v1/signup**`, (route) =>
    responder(route, 200, { id: '00000000-0000-4000-8000-000000000002', email: 'nova@exemplo.com', identities: [{}] }),
  )
  await page.goto('/entrar')
  await page.getByRole('button', { name: 'Criar conta' }).click()
  await page.getByLabel('E-mail').fill('nova@exemplo.com')
  await page.getByLabel('Senha', { exact: true }).fill('segredo123')
  await page.getByRole('button', { name: 'Criar conta' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Confira seu e-mail' })).toBeVisible()
  await expect(page.getByRole('status')).toContainText('nova@exemplo.com')
})

test('after signing in the person sees the home and opens the profile', async ({ page }) => {
  await simularLogin(page)
  await simularMeuPerfil(page)
  await page.goto('/perfil')
  await entrar(page)

  await expect(page).toHaveURL('/perfil')
  await expect(page.getByRole('heading', { level: 1, name: perfilDaAna.displayName })).toBeVisible()

  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Início' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'O que vamos provar hoje?' })).toBeVisible()
  await expect(page.getByRole('article').first()).toBeVisible()
})

test('a person without profile completes the sign up', async ({ page }) => {
  let perfil: unknown = null
  await simularLogin(page)
  await page.route(`${apiUrl}/api/me`, async (route) => {
    if (route.request().method() === 'POST') {
      perfil = { ...perfilDaAna, city: undefined, avatarColor: 0 }
      await responder(route, 201, perfil)
      return
    }
    await (perfil ? responder(route, 200, perfil) : responder(route, 404, { status: 404, detail: 'Perfil ainda não cadastrado' }))
  })
  await page.route(`${apiUrl}/api/profiles/username-availability**`, (route) => responder(route, 200, { available: true }))
  await page.goto('/entrar')
  await entrar(page)

  await expect(page).toHaveURL('/cadastro')
  await page.getByLabel('@usuário').fill('ana.silva')
  await expect(page.getByText('@ana.silva está livre.')).toBeVisible()
  await page.getByLabel('Nome').fill('Ana Silva')
  await page.getByRole('button', { name: 'Criar perfil' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Ana Silva' })).toBeVisible()
})

test('unknown path shows not found and links back home', async ({ page }) => {
  await page.goto('/nao-existe')
  await expect(page.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible()
  await page.getByRole('link', { name: 'Voltar para o início' }).click()
  await expect(page).toHaveURL('/entrar')
})
