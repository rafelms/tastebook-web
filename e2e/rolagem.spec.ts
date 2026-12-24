import { expect, test, type Page } from '@playwright/test'
import { apiUrl, entrar, focoCoberto, perfilDaAna, responder, simularLogin, simularMeuPerfil } from './simulacao.ts'

const palmas = { id: 1721000, name: 'Palmas', state: 'TO' }

function restaurante(numero: number) {
  return {
    id: `r${numero}`,
    name: `Restaurante ${numero}`,
    address: 'Av. Parque, 10',
    neighborhood: 'Graciosa',
    city: palmas,
    cuisine: { id: 2, name: 'Peixes' },
    lat: -10.184,
    lng: -48.333,
    status: 'active',
  }
}

async function entrarNoPerfil(page: Page) {
  await simularLogin(page)
  await simularMeuPerfil(page, { ...perfilDaAna, admin: true })
  await page.route(`${apiUrl}/api/cuisines**`, (route) => responder(route, 200, { items: [] }))
  await page.route(/\/api\/admin\/restaurants/, async (route) => {
    const parametros = new URL(route.request().url()).searchParams
    const pagina = Number(parametros.get('page') ?? 0)
    const items = Array.from({ length: 20 }, (_, indice) => restaurante(pagina * 20 + indice + 1))
    await responder(route, 200, { items, page: pagina, size: 20, totalItems: 40, totalPages: 2 })
  })
  await page.goto('/perfil')
  await entrar(page)
  await expect(page.getByRole('heading', { level: 1, name: perfilDaAna.displayName })).toBeVisible()
}

const rolagem = (page: Page) => page.evaluate(() => Math.round(window.scrollY))
const rolar = (page: Page, posicao: number) => page.evaluate((y) => window.scrollTo(0, y), posicao)
const navegar = (page: Page, nome: string) =>
  page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: nome }).click()

test('opening a screen starts at the top and going back returns to the position', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 500 })
  await entrarNoPerfil(page)
  await navegar(page, 'Início')
  await expect(page.getByRole('heading', { level: 1, name: /provar hoje/ })).toBeVisible()
  await rolar(page, 600)

  await navegar(page, 'Perfil')
  await expect(page.getByRole('heading', { level: 1, name: perfilDaAna.displayName })).toBeVisible()
  await expect.poll(() => rolagem(page)).toBe(0)

  await page.goBack()
  await expect.poll(() => rolagem(page)).toBe(600)
})

test('going back to a list keeps the loaded pages and the position', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 })
  await entrarNoPerfil(page)
  await page.getByRole('link', { name: 'Restaurantes' }).click()
  await page.getByRole('button', { name: 'Mostrar mais' }).click()
  await expect(page.getByRole('article')).toHaveCount(40)
  const editar = page.getByRole('link', { name: 'Editar Restaurante 30', exact: true })
  await editar.scrollIntoViewIfNeeded()
  const antes = await rolagem(page)

  await editar.click()
  await expect(page.getByRole('heading', { level: 1, name: 'Editar restaurante' })).toBeInViewport()
  await page.goBack()

  await expect(page.getByRole('article')).toHaveCount(40)
  await expect.poll(() => rolagem(page)).toBe(antes)
})

test('changing the filter or the search does not scroll', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 })
  await entrarNoPerfil(page)
  await page.getByRole('link', { name: 'Restaurantes' }).click()
  await expect(page.getByRole('article')).toHaveCount(20)
  await rolar(page, 150)

  await page.getByRole('button', { name: 'Ativos' }).click()
  await expect(page).toHaveURL(/status=active/)
  await expect(page.getByRole('article')).toHaveCount(20)
  expect(await rolagem(page)).toBe(150)

  await page.getByRole('searchbox').fill('rest')
  await expect(page).toHaveURL(/q=rest/)
  await expect(page.getByRole('article')).toHaveCount(20)
  expect(await rolagem(page)).toBe(150)
})

test('the skip link still moves to the content', async ({ page }) => {
  await entrarNoPerfil(page)
  await navegar(page, 'Início')
  const pular = page.getByRole('link', { name: 'Pular para o conteúdo' })
  await pular.focus()

  await page.keyboard.press('Enter')

  await expect(page).toHaveURL(/#conteudo$/)
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport()
})

test('loading the last page moves the focus to the first new item', async ({ page }) => {
  await entrarNoPerfil(page)
  await page.getByRole('link', { name: 'Restaurantes' }).click()
  await page.getByRole('button', { name: 'Mostrar mais' }).focus()

  await page.keyboard.press('Enter')

  await expect(page.getByRole('listitem').filter({ has: page.getByRole('article', { name: 'Restaurante 21' }) })).toBeFocused()
})

for (const altura of [812, 500]) {
  test(`after an error saving the profile the button keeps the focus, uncovered, at ${altura}px`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: altura })
    await entrarNoPerfil(page)
    await page.route(`${apiUrl}/api/me`, (route) =>
      route.request().method() === 'PATCH'
        ? responder(route, 503, { status: 503 })
        : responder(route, 200, perfilDaAna),
    )
    await page.getByRole('button', { name: 'Editar perfil' }).click()
    await page.getByLabel('Nome').fill('Ana Souza')
    const salvar = page.getByRole('button', { name: 'Salvar' })
    await salvar.evaluate((elemento) => elemento.scrollIntoView({ block: 'end' }))
    await salvar.focus()

    await page.keyboard.press('Enter')

    await expect(page.getByRole('alert')).toBeAttached()
    await expect(salvar).toBeFocused()
    await expect.poll(() => focoCoberto(page)).toBeNull()
  })

  test(`after an error creating the profile the button keeps the focus, in view, at ${altura}px`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: altura })
    await simularLogin(page)
    await page.route(`${apiUrl}/api/me`, (route) =>
      route.request().method() === 'POST'
        ? responder(route, 503, { status: 503 })
        : responder(route, 404, { status: 404 }),
    )
    await page.route(`${apiUrl}/api/profiles/username-availability**`, (route) => responder(route, 200, { available: true }))
    await page.goto('/cadastro')
    await entrar(page)
    await page.getByLabel('@usuário').fill('ana.silva')
    await page.getByLabel('Nome').fill('Ana Silva')
    const criar = page.getByRole('button', { name: 'Criar perfil' })
    await criar.evaluate((elemento) => elemento.scrollIntoView({ block: 'end' }))
    await criar.focus()

    await page.keyboard.press('Enter')

    await expect(page.getByRole('alert')).toBeAttached()
    await expect(criar).toBeFocused()
    await expect.poll(() => focoCoberto(page)).toBeNull()
  })
}

test('on the computer the focus ring of "Salvar" is not clipped after an error', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 700 })
  await entrarNoPerfil(page)
  await page.route(`${apiUrl}/api/me`, (route) =>
    route.request().method() === 'PATCH' ? responder(route, 503, { status: 503 }) : responder(route, 200, perfilDaAna),
  )
  await page.getByRole('button', { name: 'Editar perfil' }).click()
  await page.getByLabel('Nome').fill('Ana Souza')
  const salvar = page.getByRole('button', { name: 'Salvar' })
  await salvar.evaluate((elemento) => elemento.scrollIntoView({ block: 'end' }))
  await salvar.focus()

  await page.keyboard.press('Enter')

  await expect(page.getByRole('alert')).toBeAttached()
  await expect.poll(() => focoCoberto(page)).toBeNull()
})

test('the skip link does not jump back to the position of the first screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 500 })
  await entrarNoPerfil(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: /provar hoje/ })).toBeVisible()
  await rolar(page, 600)
  await navegar(page, 'Perfil')
  await expect(page.getByRole('heading', { level: 1, name: perfilDaAna.displayName })).toBeVisible()
  const pular = page.getByRole('link', { name: 'Pular para o conteúdo' })
  await pular.focus()

  await page.keyboard.press('Enter')

  await page.waitForTimeout(500)
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport()
})
