import { expect, test, type Page } from '@playwright/test'
import { apiUrl, entrar, focoCoberto, perfilDaAna, responder, simularLogin, simularMeuPerfil } from './simulacao.ts'

const palmas = { id: 1721000, name: 'Palmas', state: 'TO' }
const bia = { username: 'bia', displayName: 'Bia Lopes', avatarColor: 1 }
const restaurante = {
  id: 'r1',
  name: 'Cantina Aurora',
  address: 'Rua das Figueiras, 120',
  neighborhood: 'Pinheiros',
  city: palmas,
  cuisine: { id: 1, name: 'Italiana' },
  lat: -10,
  lng: -48,
  rating: 87,
  ratingCount: 23,
}
const pratos = ['Tagliatelle ao ragu', 'Tortelli de abóbora', 'Tiramisù', 'Burrata com tomate'].map((name, indice) => ({
  id: `p${indice + 1}`,
  name,
  rating: indice === 3 ? null : 91 - indice * 5,
  ratingCount: indice === 3 ? 0 : 12 - indice,
  addedBy: bia,
}))
const visita = (numero: number) => ({
  id: `v${numero}`,
  author: bia,
  stars: 5,
  comment: `Visita ${numero}: a massa chega no ponto e o ragu é bem apurado.`,
  dishes: [{ id: 'p1', name: 'Tagliatelle ao ragu', score: 95 }],
  createdAt: new Date().toISOString(),
})

async function simular(page: Page, { avaliacoes = 1, autor = bia, comentario = '' } = {}) {
  const rede = { fora: false }
  await simularLogin(page)
  await simularMeuPerfil(page)
  await page.route(`${apiUrl}/api/profiles/bia`, (route) =>
    responder(route, 200, { ...perfilDaAna, username: 'bia', displayName: 'Bia Lopes' }),
  )
  await page.route(/\/api\/(restaurants|dishes)/, async (route) => {
    if (rede.fora) {
      await route.abort('internetdisconnected')
      return
    }
    const url = new URL(route.request().url())
    const caminho = url.pathname
    if (caminho === '/api/restaurants') {
      const items = Array.from({ length: 20 }, (_, indice) => ({
        ...restaurante,
        id: `r${indice + 1}`,
        name: indice === 0 ? restaurante.name : `Cantina ${indice + 1}`,
      }))
      await responder(route, 200, { items, page: 0, size: 20, totalItems: 20, totalPages: 1 })
    } else if (caminho.endsWith('/dishes')) {
      await responder(route, 200, { items: pratos, page: 0, size: 20, totalItems: pratos.length, totalPages: 1 })
    } else if (caminho.endsWith('/ratings')) {
      const items = caminho.includes('p4')
        ? []
        : Array.from({ length: avaliacoes }, (_, indice) => ({ id: `a${indice}`, author: autor, score: 95, comment: comentario || 'Volto logo.' }))
      await responder(route, 200, { items, nextCursor: null })
    } else if (caminho.endsWith('/visits')) {
      const segunda = url.searchParams.has('cursor')
      await responder(route, 200, {
        items: segunda ? [visita(3)] : [{ ...visita(1), author: autor, ...(comentario && { comment: comentario }) }, visita(2)],
        nextCursor: segunda ? null : 'abc',
      })
    } else {
      await responder(route, 200, restaurante)
    }
  })
  await page.goto('/')
  await entrar(page)
  await expect(page.getByRole('heading', { level: 1, name: /provar hoje/ })).toBeVisible()
  return async (fora: boolean) => {
    rede.fora = fora
    await page.context().setOffline(fora)
  }
}

const rolagem = (page: Page) => page.evaluate(() => Math.round(window.scrollY))
const titulo = (page: Page, nome: string) => page.getByRole('heading', { level: 1, name: nome })

async function buscarEAbrir(page: Page) {
  await page.getByRole('link', { name: 'Buscar restaurante' }).click()
  const campo = page.getByRole('searchbox', { name: 'Buscar restaurante' })
  await expect(campo).toBeFocused()
  await campo.fill('cant')
  await page.getByRole('link', { name: 'Cantina Aurora' }).click()
  await expect(titulo(page, 'Cantina Aurora')).toBeVisible()
}

test('from the search to the page, a dish, its ratings and who has been there', async ({ page }) => {
  const erros: string[] = []
  page.on('pageerror', (erro) => erros.push(erro.message))
  await simular(page)
  await buscarEAbrir(page)

  await expect(page.getByRole('button', { name: /Tagliatelle/ })).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByText('Volto logo.')).toBeVisible()
  await page.getByRole('button', { name: /Burrata/ }).click()
  await expect(page.getByText('Ninguém deu nota para este prato ainda.')).toBeVisible()
  await expect(page.getByRole('button', { name: /Tagliatelle/ })).toHaveAttribute('aria-expanded', 'false')
  await page.getByRole('button', { name: 'Ver mais visitas' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Visita 3' }).first()).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect(erros).toEqual([])
})

test('going back returns to the same dish and position, and then to the search as it was', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 600 })
  await simular(page)
  await buscarEAbrir(page)
  await page.getByRole('button', { name: /Tortelli/ }).click()
  const pessoa = page.getByRole('list', { name: 'Avaliações de Tortelli de abóbora' }).getByRole('link', { name: 'Bia Lopes' })
  await pessoa.scrollIntoViewIfNeeded()
  const antes = await rolagem(page)

  await pessoa.click()
  await expect(titulo(page, 'Bia Lopes')).toBeVisible()
  await expect.poll(() => rolagem(page)).toBe(0)
  await page.goBack()

  await expect(page.getByRole('button', { name: /Tortelli/ })).toHaveAttribute('aria-expanded', 'true')
  await expect.poll(() => rolagem(page)).toBe(antes)
  await page.getByRole('button', { name: 'Voltar' }).click()
  await expect(titulo(page, 'Buscar')).toBeVisible()
  await expect(page.getByRole('searchbox')).toHaveValue('cant')
  await expect(page.getByRole('searchbox')).not.toBeFocused()
})

test('a direct link through the login goes to the search from "Voltar"', async ({ page }) => {
  await simular(page)
  await page.context().clearCookies()
  await page.evaluate(() => window.localStorage.clear())
  await page.goto('/r/r1')
  await entrar(page)
  await expect(titulo(page, 'Cantina Aurora')).toBeVisible()

  await page.getByRole('button', { name: 'Voltar' }).click()

  await expect(titulo(page, 'Buscar')).toBeVisible()
})

test('without connection each block says so and recovers', async ({ page }) => {
  const mudarRede = await simular(page)
  await page.getByRole('link', { name: 'Buscar restaurante' }).click()
  await mudarRede(true)
  await page.getByRole('searchbox').fill('cant')
  await expect(page.getByRole('alert')).toContainText('Confira sua conexão')

  await mudarRede(false)
  await expect(page.getByRole('link', { name: 'Cantina Aurora' })).toBeVisible()
})

for (const altura of [812, 500]) {
  test(`keyboard focus in the restaurant page is never under the bar at ${altura}px`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: altura })
    await simular(page)
    await buscarEAbrir(page)
    await expect(page.getByText('Volto logo.')).toBeVisible()

    const cobertos: string[] = []
    for (const tecla of ['Tab', 'Shift+Tab']) {
      for (let passo = 0; passo < 16; passo++) {
        await page.keyboard.press(tecla)
        const coberto = await focoCoberto(page)
        if (coberto) {
          cobertos.push(coberto)
        }
      }
    }
    expect(cobertos).toEqual([])
  })
}

test('closing the open dish does not move the screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 600 })
  await simular(page)
  await buscarEAbrir(page)
  await expect(page.getByText('Volto logo.')).toBeVisible()
  const botao = page.getByRole('button', { name: /Tagliatelle/ })
  await botao.evaluate((elemento) => elemento.scrollIntoView({ block: 'start' }))
  const antes = await rolagem(page)
  expect(antes).toBeGreaterThan(0)

  await botao.click()

  await expect(botao).toHaveAttribute('aria-expanded', 'false')
  await page.waitForTimeout(200)
  expect(await rolagem(page)).toBe(antes)
})

test('the tapped dish stays on screen when a long one above it closes', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 600 })
  await simular(page, { avaliacoes: 20 })
  await buscarEAbrir(page)
  await page.addStyleTag({ content: '* { overflow-anchor: none !important; }' })
  await expect(page.getByText('Volto logo.')).toHaveCount(20)
  const botao = page.getByRole('button', { name: /Tiramisù/ })

  await botao.click()

  await expect(botao).toHaveAttribute('aria-expanded', 'true')
  await expect(botao).toBeInViewport({ ratio: 1 })
  await expect(botao).toBeFocused()
})

test('a long name without spaces does not widen the page', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 })
  await simular(page, { autor: { username: 'bia', displayName: 'Bia'.repeat(20), avatarColor: 1 } })
  await buscarEAbrir(page)
  await expect(page.getByText('Volto logo.')).toBeVisible()
  await expect(page.getByRole('article', { name: /BiaBia/ })).toBeVisible()

  const largos = await page.locator('main a[href="/u/bia"]').evaluateAll((links) =>
    links.filter((link) => link.getBoundingClientRect().right > link.closest('article')!.getBoundingClientRect().right).length,
  )

  expect(largos).toBe(0)
})

test('the restaurant page recovers after losing the connection', async ({ page }) => {
  const mudarRede = await simular(page)
  await page.getByRole('link', { name: 'Buscar restaurante' }).click()
  await page.getByRole('searchbox').fill('cant')
  await expect(page.getByRole('link', { name: 'Cantina Aurora' })).toBeVisible()
  await mudarRede(true)
  await page.getByRole('link', { name: 'Cantina Aurora' }).click()
  await expect(page.getByRole('alert')).toContainText('Confira sua conexão')
  await mudarRede(false)
  await expect(titulo(page, 'Cantina Aurora')).toBeVisible()
  await expect(page.getByText('Volto logo.')).toBeVisible()

  await mudarRede(true)
  await page.getByRole('button', { name: /Tortelli/ }).click()
  await page.getByRole('button', { name: 'Ver mais visitas' }).click()
  await expect(page.getByRole('alert')).toHaveCount(2)
  await mudarRede(false)
  await expect(page.getByRole('list', { name: 'Avaliações de Tortelli de abóbora' })).toBeVisible()
})

test('line breaks in comments are kept', async ({ page }) => {
  await simular(page)
  const comentario = 'Primeira linha.\nSegunda linha.'
  await page.route(/\/api\/dishes\/p1\/ratings/, (route) =>
    responder(route, 200, { items: [{ id: 'a1', author: bia, score: 95, comment: comentario }], nextCursor: null }),
  )
  await page.route(/\/api\/restaurants\/r1\/visits/, (route) =>
    responder(route, 200, { items: [{ ...visita(1), comment: comentario }], nextCursor: null }),
  )

  await buscarEAbrir(page)

  for (const regiao of ['Cardápio da galera', 'Quem já foi']) {
    const texto = page.getByRole('region', { name: regiao }).getByText('Primeira linha.')
    await expect(texto).toBeVisible()
    expect(await texto.innerText()).toBe(comentario)
  }
})

test('"Voltar" still goes to the search after skipping to the content', async ({ page }) => {
  await simular(page)
  await buscarEAbrir(page)
  await page.getByRole('link', { name: 'Pular para o conteúdo' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('main')).toBeFocused()

  await page.getByRole('button', { name: 'Voltar' }).click()

  await expect(titulo(page, 'Buscar')).toBeVisible()
  await expect(page.getByRole('searchbox')).toHaveValue('cant')
})

test('long words without spaces never widen the search or the page', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 })
  await simular(page)
  const palavra = 'Pneumoultramicroscopicossilicovulcanocon'.padEnd(45, 'x')
  const longo = { ...restaurante, name: palavra, address: palavra, neighborhood: palavra, cuisine: { id: 1, name: palavra } }
  await page.route(/\/api\/restaurants\?/, (route) => responder(route, 200, { items: [longo], page: 0, size: 20, totalItems: 1, totalPages: 1 }))
  await page.route(/\/api\/restaurants\/r1$/, (route) => responder(route, 200, longo))
  await page.route(/\/api\/restaurants\/r1\/dishes/, (route) =>
    responder(route, 200, { items: [{ ...pratos[0], name: palavra, addedBy: { ...bia, displayName: palavra } }], page: 0, size: 20, totalItems: 1, totalPages: 1 }),
  )
  await page.route(/\/api\/dishes\/p1\/ratings/, (route) =>
    responder(route, 200, { items: [{ id: 'a1', author: bia, score: 95, comment: palavra }], nextCursor: null }),
  )
  await page.route(/\/api\/restaurants\/r1\/visits/, (route) =>
    responder(route, 200, { items: [{ ...visita(1), comment: palavra, dishes: [{ id: 'p1', name: palavra, score: 95 }] }], nextCursor: null }),
  )
  const largura = () => page.evaluate(() => document.documentElement.scrollWidth)
  await page.getByRole('link', { name: 'Buscar restaurante' }).click()
  await page.getByRole('searchbox').fill('pne')
  await expect(page.getByRole('link', { name: palavra })).toBeVisible()
  expect(await largura()).toBe(375)

  await page.getByRole('link', { name: palavra }).click()
  await expect(page.getByRole('region', { name: 'Quem já foi' }).getByRole('article')).toBeVisible()
  await expect(page.getByRole('list', { name: /Avaliações de/ })).toBeVisible()

  expect(await largura()).toBe(375)
})

test('long comments of the restaurant page have "Ver mais"', async ({ page }) => {
  const comentario = 'A massa chega no ponto e o ragu é bem apurado, com um molho que vale a volta. '.repeat(8)
  await simular(page, { comentario })
  await page.goto('/r/r1')
  const quemJaFoi = page.getByRole('region', { name: 'Quem já foi' })
  const cardapio = page.getByRole('region', { name: 'Cardápio da galera' })

  for (const area of [quemJaFoi, cardapio]) {
    const botao = area.getByRole('button', { name: 'Ver mais do comentário de Bia Lopes' })
    await expect(botao).toBeVisible()
    const texto = area.locator('p', { hasText: 'A massa chega no ponto' }).first()
    expect((await texto.boundingBox())!.height).toBe(144)
    expect((await botao.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    await botao.click()
    expect((await texto.boundingBox())!.height).toBeGreaterThan(144)
  }
  await expect(quemJaFoi.getByRole('button', { name: /Ver mais do comentário/ })).toHaveCount(0)
})

test('going back to "Quem já foi" with a failed page does not jump to the end', async ({ page }) => {
  await simular(page)
  await page.route(/\/visits\?.*cursor/, (route) => responder(route, 503, {}))
  await page.goto('/r/r1')
  const quemJaFoi = page.getByRole('region', { name: 'Quem já foi' })
  await quemJaFoi.getByRole('button', { name: 'Ver mais visitas' }).click()
  await expect(quemJaFoi.getByRole('alert')).toBeVisible()
  await page.evaluate(() => window.scrollTo(0, 0))

  await quemJaFoi.getByRole('link', { name: 'Bia Lopes' }).first().evaluate((link) => (link as HTMLElement).click())
  await expect(page.getByRole('heading', { level: 1, name: 'Bia Lopes' })).toBeVisible()
  await page.goBack()

  await expect(page.getByRole('heading', { level: 1, name: 'Cantina Aurora' })).toBeVisible()
  await page.waitForFunction(() => new Promise((resolver) => setTimeout(() => resolver(true), 500)))
  expect(await page.evaluate(() => window.scrollY)).toBeLessThanOrEqual(2)
})

test('going back to the middle of "Quem já foi" with a failed page keeps the place while it asks again', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 500 })
  await simular(page)
  await page.route(/\/visits\?.*cursor/, (route) => responder(route, 503, {}))
  let segurar = false
  let liberar: () => void = () => {}
  await page.route(/\/visits\?(?!.*cursor)/, async (route) => {
    if (segurar) {
      await new Promise<void>((resolver) => (liberar = resolver))
    }
    await route.fallback()
  })
  await page.goto('/r/r1')
  const quemJaFoi = page.getByRole('region', { name: 'Quem já foi' })
  await quemJaFoi.getByRole('button', { name: 'Ver mais visitas' }).click()
  await expect(quemJaFoi.getByRole('alert')).toBeVisible()
  const cartao = quemJaFoi.getByRole('article').nth(0)
  await cartao.evaluate((elemento) => elemento.scrollIntoView())
  const link = cartao.getByRole('link', { name: 'Bia Lopes' })
  const antes = (await cartao.boundingBox())!.y

  await link.click()
  await expect(page.getByRole('heading', { level: 1, name: 'Bia Lopes' })).toBeVisible()
  segurar = true
  await page.goBack()
  await expect(cartao).toBeAttached()
  const esperar = () => page.waitForFunction(() => new Promise((resolver) => setTimeout(() => resolver(true), 400)))
  await esperar()
  const durante = (await cartao.boundingBox())!.y
  await expect(quemJaFoi.getByRole('alert')).toHaveCount(0)
  liberar()
  await esperar()

  expect(Math.abs(durante - antes)).toBeLessThanOrEqual(2)
  expect(Math.abs((await cartao.boundingBox())!.y - antes)).toBeLessThanOrEqual(2)
})
