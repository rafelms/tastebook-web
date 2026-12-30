import { expect, test, type Page } from '@playwright/test'
import { apiUrl, entrar, perfilDaAna, responder, simularLogin, simularMeuPerfil } from './simulacao.ts'

const palmas = { id: 1721000, name: 'Palmas', state: 'TO' }
const cozinhas = [{ id: 2, slug: 'peixes', name: 'Peixes' }]

async function simularRestaurantes(page: Page) {
  const restaurantes: Record<string, unknown>[] = []
  const envios: unknown[] = []
  await page.route(`${apiUrl}/api/cuisines**`, (route) => responder(route, 200, { items: cozinhas }))
  await page.route(`${apiUrl}/api/cities**`, (route) => responder(route, 200, { items: [palmas] }))
  await page.route(/\/api\/admin\/restaurants/, async (route) => {
    const pedido = route.request()
    if (pedido.method() === 'GET') {
      const situacao = new URL(pedido.url()).searchParams.get('status')
      const items = restaurantes.filter((item) => !situacao || item.status === situacao)
      await responder(route, 200, { items, page: 0, size: 20, totalItems: items.length, totalPages: 1 })
      return
    }
    if (pedido.method() === 'POST') {
      const dados = pedido.postDataJSON() as Record<string, unknown>
      envios.push(dados)
      restaurantes.push({ ...dados, id: 'r1', city: palmas, cuisine: cozinhas[0], status: 'active' })
      await responder(route, 201, restaurantes[0])
      return
    }
    if (pedido.method() === 'PATCH') {
      const mudancas = pedido.postDataJSON() as Record<string, unknown>
      envios.push(mudancas)
      Object.assign(restaurantes[0] ?? {}, mudancas)
      await responder(route, 200, restaurantes[0])
      return
    }
    await responder(route, 204)
  })
  return envios
}

async function abrirPerfil(page: Page) {
  await simularLogin(page)
  await simularMeuPerfil(page, { ...perfilDaAna, admin: true })
  await page.goto('/perfil')
  await entrar(page)
  await expect(page.getByRole('heading', { level: 1, name: perfilDaAna.displayName })).toBeVisible()
}

test('an admin creates, edits, hides and reactivates a restaurant', async ({ page }) => {
  const envios = await simularRestaurantes(page)
  await abrirPerfil(page)

  await page.getByRole('link', { name: 'Restaurantes' }).click()
  await expect(page.getByText('Nada por aqui ainda.')).toBeVisible()
  await page.getByRole('link', { name: 'Novo restaurante' }).click()

  await page.getByLabel('Nome').fill('Cantina da Orla')
  await page.getByLabel('Endereço').fill('Av. Parque, 10')
  await page.getByLabel('CEP').fill('77001-234')
  await page.getByLabel('Bairro').fill('Graciosa')
  await page.getByRole('combobox', { name: 'Cidade' }).fill('pal')
  await page.getByRole('option', { name: 'Palmas, TO' }).click()
  await page.getByRole('combobox', { name: 'Tipo de comida' }).click()
  await page.getByRole('option', { name: 'Peixes' }).click()
  await page.getByLabel('Latitude').fill('-10,184')
  await page.getByLabel('Longitude').fill('-48.333')
  await page.getByRole('button', { name: 'Salvar' }).click()

  await expect(page.getByRole('status', { name: 'Aviso' })).toContainText('Restaurante cadastrado.')
  await page.getByRole('link', { name: 'Editar Cantina da Orla' }).click()
  await page.getByLabel('Bairro').fill('Centro')
  await page.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByRole('status', { name: 'Aviso' })).toContainText('Alterações salvas.')
  expect(envios.at(-1)).toEqual({ neighborhood: 'Centro' })

  await page.getByRole('button', { name: 'Ocultar Cantina da Orla' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Ocultar' }).click()
  await expect(page.getByRole('article', { name: 'Cantina da Orla' })).toContainText('Oculto')

  await page.getByRole('button', { name: 'Reativar Cantina da Orla' }).click()
  await expect(page.getByRole('status', { name: 'Aviso' })).toContainText('Restaurante reativado.')
  await expect(page.getByRole('button', { name: 'Ocultar Cantina da Orla' })).toBeFocused()

  await page.getByRole('link', { name: 'Editar Cantina da Orla' }).click()
  await page.reload()
  await expect(page).toHaveURL('/equipe/restaurantes')
})

function restauranteDeTeste(numero: number) {
  return {
    id: `r${numero}`,
    name: `Restaurante ${numero}`,
    address: 'Av. Parque, 10',
    neighborhood: 'Graciosa',
    city: palmas,
    cuisine: cozinhas[0],
    lat: -10.184,
    lng: -48.333,
    status: 'active',
  }
}

async function simularRede(page: Page) {
  const rede = { fora: false, envios: 0 }
  await page.route(`${apiUrl}/api/cuisines**`, (route) => responder(route, 200, { items: cozinhas }))
  await page.route(`${apiUrl}/api/cities**`, (route) => responder(route, 200, { items: [palmas] }))
  await page.route(/\/api\/admin\/restaurants/, async (route) => {
    if (rede.fora) {
      await route.abort('internetdisconnected')
      return
    }
    const metodo = route.request().method()
    if (metodo === 'GET') {
      const items = [restauranteDeTeste(1)]
      await responder(route, 200, { items, page: 0, size: 20, totalItems: 1, totalPages: 1 })
      return
    }
    if (metodo !== 'OPTIONS') {
      rede.envios += 1
    }
    await responder(route, metodo === 'POST' ? 201 : 200, restauranteDeTeste(1))
  })
  await abrirPerfil(page)
  const mudarRede = async (fora: boolean) => {
    rede.fora = fora
    await page.context().setOffline(fora)
  }
  return { rede, mudarRede }
}

const semConexao = 'Confira sua conexão'

async function preencherFormulario(page: Page) {
  await page.getByLabel('Nome').fill('Cantina da Orla')
  await page.getByLabel('Endereço').fill('Av. Parque, 10')
  await page.getByLabel('CEP').fill('77001-234')
  await page.getByLabel('Bairro').fill('Graciosa')
  await page.getByRole('combobox', { name: 'Cidade' }).fill('pal')
  await page.getByRole('option', { name: 'Palmas, TO' }).click()
  await page.getByRole('combobox', { name: 'Tipo de comida' }).click()
  await page.getByRole('option', { name: 'Peixes' }).click()
  await page.getByLabel('Latitude').fill('-10,184')
  await page.getByLabel('Longitude').fill('-48.333')
}

test('without connection, creating says so and nothing is sent later on its own', async ({ page }) => {
  const { rede, mudarRede } = await simularRede(page)
  await page.getByRole('link', { name: 'Restaurantes' }).click()
  await page.getByRole('link', { name: 'Novo restaurante' }).click()
  await preencherFormulario(page)
  await mudarRede(true)

  await page.getByRole('button', { name: 'Salvar' }).click()

  await expect(page.getByRole('alert')).toContainText(semConexao)
  await expect(page.getByRole('button', { name: 'Cancelar' })).toBeEnabled()
  await mudarRede(false)
  await page.waitForTimeout(1500)
  expect(rede.envios).toBe(0)
  await page.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByRole('status', { name: 'Aviso' })).toContainText('Restaurante cadastrado.')
  expect(rede.envios).toBe(1)
})
