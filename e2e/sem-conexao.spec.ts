import { expect, test, type Page } from '@playwright/test'
import { apiUrl, entrar, perfilDaAna, responder, simularLogin } from './simulacao.ts'

async function simularPerfil(page: Page, existe: boolean) {
  const rede = { fora: false, envios: 0 }
  await simularLogin(page)
  await page.route(`${apiUrl}/api/me`, async (route) => {
    if (rede.fora) {
      await route.abort('internetdisconnected')
      return
    }
    const metodo = route.request().method()
    if (metodo === 'POST' || metodo === 'PATCH') {
      rede.envios += 1
    }
    if (metodo === 'GET' && !existe) {
      await responder(route, 404, { status: 404, detail: 'Perfil ainda não cadastrado' })
      return
    }
    await responder(route, 200, perfilDaAna)
  })
  await page.route(`${apiUrl}/api/profiles/username-availability**`, (route) => responder(route, 200, { available: true }))
  const mudarRede = async (fora: boolean) => {
    rede.fora = fora
    await page.context().setOffline(fora)
  }
  return { rede, mudarRede }
}

async function conferirSemEnvio(page: Page, botao: string, rede: { envios: number }, mudarRede: (fora: boolean) => Promise<void>) {
  await expect(page.getByRole('alert')).toContainText('Confira sua conexão')
  await expect(page.getByRole('button', { name: botao })).toBeEnabled()
  await mudarRede(false)
  await page.waitForTimeout(1500)
  expect(rede.envios).toBe(0)
}

test('without connection, the profile edit says so and is not sent later', async ({ page }) => {
  const { rede, mudarRede } = await simularPerfil(page, true)
  await page.goto('/perfil')
  await entrar(page)
  await page.getByRole('button', { name: 'Editar perfil' }).click()
  await page.getByLabel('Nome').fill('Ana Souza')
  await mudarRede(true)

  await page.getByRole('button', { name: 'Salvar' }).click()

  await conferirSemEnvio(page, 'Salvar', rede, mudarRede)
})

test('without connection, the profile creation says so and is not sent later', async ({ page }) => {
  const { rede, mudarRede } = await simularPerfil(page, false)
  await page.goto('/cadastro')
  await entrar(page)
  await page.getByLabel('@usuário').fill('ana.silva')
  await page.getByLabel('Nome').fill('Ana Silva')
  await expect(page.getByText('está livre')).toBeVisible()
  await mudarRede(true)

  await page.getByRole('button', { name: 'Criar perfil' }).click()

  await conferirSemEnvio(page, 'Criar perfil', rede, mudarRede)
})

test('without connection, the Google button says so instead of leaving the page', async ({ page }) => {
  await page.goto('/entrar')
  await expect(page.getByRole('button', { name: 'Continuar com Google' })).toBeVisible()
  await page.context().setOffline(true)

  await page.getByRole('button', { name: 'Continuar com Google' }).click()

  await expect(page.getByRole('alert')).toContainText('Confira sua conexão')
  await expect(page).toHaveURL('/entrar')
})
