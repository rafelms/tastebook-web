import { expect, test, type Page } from '@playwright/test'
import { bloquearArmazenamento, entrar, responder, simularLogin, simularMeuPerfil, supabaseUrl } from './simulacao.ts'

const fundoClaro = 'rgb(246, 239, 230)'
const fundoEscuro = 'rgb(31, 27, 24)'

async function abrirPerfil(page: Page) {
  await simularLogin(page)
  await simularMeuPerfil(page)
  await page.goto('/perfil')
  await entrar(page)
  await expect(page.getByRole('group', { name: 'Aparência' })).toBeVisible()
}

async function esperarTema(page: Page, tema: 'claro' | 'escuro') {
  await expect(page.locator('body')).toHaveCSS('background-color', tema === 'claro' ? fundoClaro : fundoEscuro)
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', tema === 'claro' ? '#F6EFE6' : '#1F1B18')
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
})

test('opens light on a dark device when nothing was chosen', async ({ page }) => {
  await page.goto('/entrar')
  await expect(page.getByRole('heading', { level: 1, name: 'Bom te ver de novo' })).toBeVisible()
  await esperarTema(page, 'claro')
})

test('choosing dark applies at once and survives a reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await abrirPerfil(page)

  await page.getByText('Escuro', { exact: true }).click()
  await expect(page.getByRole('radio', { name: 'Escuro' })).toBeChecked()
  await esperarTema(page, 'escuro')

  await page.reload()
  await expect(page.getByRole('radio', { name: 'Escuro' })).toBeChecked()
  await esperarTema(page, 'escuro')
})

test('following the system tracks the device, also outside the profile', async ({ page }) => {
  await abrirPerfil(page)
  await page.getByText('Seguir o sistema').click()
  await esperarTema(page, 'escuro')

  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Início' }).click()
  await page.emulateMedia({ colorScheme: 'light' })
  await esperarTema(page, 'claro')
  await page.emulateMedia({ colorScheme: 'dark' })
  await esperarTema(page, 'escuro')
})

test('the choice stays on the sign in page after signing out', async ({ page }) => {
  await page.route(`${supabaseUrl}/auth/v1/logout**`, (route) => responder(route, 204))
  await abrirPerfil(page)
  await page.getByText('Escuro', { exact: true }).click()

  await page.getByRole('button', { name: 'Sair' }).click()

  await expect(page).toHaveURL('/entrar')
  await esperarTema(page, 'escuro')
})

test('light by default and the choice still works with all storage blocked', async ({ page }) => {
  await bloquearArmazenamento(page, ['sessionStorage', 'localStorage'])
  await abrirPerfil(page)
  await esperarTema(page, 'claro')

  await page.getByText('Escuro', { exact: true }).click()
  await esperarTema(page, 'escuro')

  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Início' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'O que vamos provar hoje?' })).toBeVisible()
  await esperarTema(page, 'escuro')
})

const aberturas = [
  { caso: 'light with nothing chosen on a dark device', salvo: null, aparelho: 'dark', tema: 'claro' },
  { caso: 'the saved dark theme on a light device', salvo: 'escuro', aparelho: 'light', tema: 'escuro' },
] as const

for (const { caso, salvo, aparelho, tema } of aberturas) {
  test(`paints ${caso} before the app loads`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: aparelho })
    if (salvo) {
      await page.addInitScript((valor) => localStorage.setItem('tastebook:tema', valor), salvo)
    }
    await page.route('**/assets/*.js', (route) => route.abort())

    await page.goto('/entrar')

    await expect(page.locator('[data-estrutura-inicial="simples"]')).toBeVisible()
    await expect(page.getByRole('heading')).toHaveCount(0)
    await esperarTema(page, tema)
  })
}
