import { expect, test, type Page } from '@playwright/test'
import { apiUrl, entrar, responder, simularLogin, simularMeuPerfil } from './simulacao.ts'

const longo = `Primeira linha.\n${'A massa chega no ponto e o ragu é bem apurado, com um molho que vale a volta. '.repeat(8)}`
const restaurante = { id: 'r1', name: 'Cantina Aurora', neighborhood: 'Pinheiros', cuisine: { id: 1, name: 'Italiana' } }

const visita = (numero: number, comentario = numero <= 3 ? longo : `Visita ${numero}.`) => ({
  id: `v${numero}`,
  author: { username: 'bia', displayName: `Pessoa ${numero}`, avatarColor: 1 },
  restaurant: { id: 'r1', name: 'Cantina Aurora', neighborhood: 'Pinheiros' },
  stars: 4,
  comment: comentario,
  dishes: [{ id: 'p1', name: 'Tagliatelle ao ragu', score: 95 }],
  createdAt: new Date().toISOString(),
})

async function simular(page: Page) {
  const rede = { pedidos: 0, publicada: false, falhar: false, paginas: 2, fora: false, liberar: () => {}, segurar: false }
  await simularLogin(page)
  await simularMeuPerfil(page)
  await page.route(`${apiUrl}/api/feed**`, async (route) => {
    if (route.request().method() === 'GET') {
      rede.pedidos++
    }
    if (rede.fora) {
      await route.abort('internetdisconnected')
      return
    }
    const cursor = new URL(route.request().url()).searchParams.get('cursor')
    if (cursor && rede.falhar) {
      await responder(route, 503, {})
      return
    }
    if (cursor && rede.segurar) {
      await new Promise<void>((resolver) => (rede.liberar = resolver))
    }
    if (cursor === 'def') {
      await responder(route, 200, { items: [visita(41, 'Fim.')], nextCursor: null })
      return
    }
    const segunda = cursor === 'abc'
    const primeira = Array.from({ length: 20 }, (_, indice) => visita(indice + 1))
    await responder(route, 200, {
      items: segunda
        ? Array.from({ length: 5 }, (_, indice) => visita(indice + 21))
        : rede.publicada
          ? [visita(99, 'Acabei de publicar.'), ...primeira]
          : primeira,
      nextCursor: segunda ? (rede.paginas > 2 ? 'def' : null) : 'abc',
    })
  })
  await page.route(/\/api\/restaurants/, async (route) => {
    const caminho = new URL(route.request().url()).pathname
    if (caminho.endsWith('/dishes')) {
      await responder(route, 200, { items: [], page: 0, size: 20, totalItems: 0, totalPages: 0 })
    } else if (caminho.endsWith('/visits')) {
      await responder(route, 200, { items: [visita(1)], nextCursor: null })
    } else {
      await responder(route, 200, restaurante)
    }
  })
  await page.route(`${apiUrl}/api/visits`, async (route) => {
    if (route.request().method() === 'POST') {
      rede.publicada = true
    }
    await responder(route, 201, { id: 'v99' })
  })
  await page.goto('/')
  await entrar(page)
  await expect(cartao(page, 1)).toBeVisible()
  return rede
}

const cartao = (page: Page, numero: number) => page.getByRole('article', { name: new RegExp(`^Pessoa ${numero} `) })
const verMais = (page: Page, numero: number) =>
  page.getByRole('button', { name: `Ver mais do comentário de Pessoa ${numero}`, exact: true })

test('scrolling to the end brings the next page once, with no side column or horizontal scroll', async ({ page }) => {
  const rede = await simular(page)

  await cartao(page, 20).scrollIntoViewIfNeeded()

  await expect(cartao(page, 25)).toBeAttached()
  await expect(page.getByRole('button', { name: 'Mostrar mais' })).toHaveCount(0)
  expect(rede.pedidos).toBe(2)
  await expect(page.getByRole('complementary', { name: 'Destaques' })).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('the next page can be asked by keyboard', async ({ page }) => {
  await page.addInitScript(() => Reflect.deleteProperty(window, 'IntersectionObserver'))
  await simular(page)

  await page.getByRole('button', { name: 'Mostrar mais' }).focus()
  await page.keyboard.press('Enter')

  await expect(cartao(page, 25)).toBeAttached()
})

test('"Ver mais" appears only on the cut comment and follows the width', async ({ page }, info) => {
  await simular(page)

  await expect(verMais(page, 1)).toBeVisible()
  await expect(verMais(page, 4)).toHaveCount(0)
  const caixa = (await verMais(page, 1).boundingBox())!
  expect(caixa.height).toBeGreaterThanOrEqual(44)
  const texto = cartao(page, 1).locator('p', { hasText: 'Primeira linha.' })
  expect((await texto.boundingBox())!.height).toBe(144)

  await verMais(page, 1).click()
  expect((await texto.boundingBox())!.height).toBeGreaterThan(144)
  await page.getByRole('button', { name: 'Ver menos do comentário de Pessoa 1', exact: true }).click()
  expect((await texto.boundingBox())!.height).toBe(144)
  await expect(verMais(page, 1)).toBeInViewport()

  test.skip(info.project.name !== 'computador', 'a largura da janela só muda no computador')
  await page.setViewportSize({ width: 375, height: 800 })
  await page.route(`${apiUrl}/api/feed**`, (route) => responder(route, 200, { items: [visita(7, 'palavra '.repeat(34))] }))
  await page.reload()
  await expect(verMais(page, 7)).toBeVisible()
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(verMais(page, 7)).toHaveCount(0)
  await page.setViewportSize({ width: 375, height: 800 })
  await expect(verMais(page, 7)).toBeVisible()
})

test('targets of the card are apart and have 44px', async ({ page }) => {
  await simular(page)
  const autor = (await cartao(page, 1).getByRole('link', { name: 'Pessoa 1' }).boundingBox())!
  const lugar = (await cartao(page, 1).getByRole('link', { name: /Cantina Aurora/ }).boundingBox())!

  expect(autor.height).toBeGreaterThanOrEqual(44)
  expect(lugar.height).toBeGreaterThanOrEqual(44)
  expect(lugar.y - (autor.y + autor.height)).toBeGreaterThanOrEqual(8)
})

for (const espera of [0, 40_000]) {
  test(`going back from a restaurant keeps the place after ${espera / 1000}s`, async ({ page }) => {
    await page.clock.install()
    const rede = await simular(page)
    await verMais(page, 2).click()
    const link = cartao(page, 8).getByRole('link', { name: /Cantina Aurora/ })
    await link.scrollIntoViewIfNeeded()
    const antes = (await cartao(page, 8).boundingBox())!.y

    await link.click()
    await expect(page.getByRole('heading', { level: 1, name: 'Cantina Aurora' })).toBeVisible()
    await page.clock.fastForward(espera)
    await page.goBack()

    await expect(cartao(page, 8)).toBeInViewport()
    await expect.poll(async () => Math.abs((await cartao(page, 8).boundingBox())!.y - antes)).toBeLessThanOrEqual(2)
    expect(rede.pedidos).toBe(1)
  })
}

for (const volta of ['the browser back', '"Início"']) {
  test(`a published visit is on top of the feed, by ${volta}`, async ({ page }) => {
    await simular(page)
    await cartao(page, 6).scrollIntoViewIfNeeded()
    await page.getByRole('link', { name: 'Registrar visita' }).first().click()
    await page.getByRole('searchbox').waitFor()
    await page.goBack()
    await cartao(page, 8).getByRole('link', { name: /Cantina Aurora/ }).click()
    await page.getByRole('link', { name: 'Adicionar um prato ao cardápio' }).click()
    await page.getByRole('button', { name: 'Publicar visita' }).click()
    await expect(page.getByText('Visita publicada!')).toBeVisible()

    if (volta === '"Início"') {
      await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Início' }).click()
    } else {
      await page.goBack()
      await page.goBack()
    }

    await expect(page.getByRole('article').first()).toContainText('Acabei de publicar.')
    if (volta === '"Início"') {
      await expect(page.getByRole('article').first()).toBeInViewport()
    }
  })
}

test('the logo and the title of the phone stay where they were', async ({ page }, info) => {
  test.skip(info.project.name !== 'celular', 'o cabeçalho é só do celular')
  await simular(page)

  const link = (await page.getByRole('link', { name: 'Tastebook, início' }).boundingBox())!
  const titulo = (await page.getByRole('heading', { level: 1 }).boundingBox())!

  expect(link.height).toBe(44)
  expect((await page.locator('header span').first().boundingBox())!.y).toBe(20)
  expect(titulo.y).toBe(80)
})

const rolagem = (page: Page) => page.evaluate(() => Math.round(window.scrollY))
const botaoDoFim = (page: Page) => page.getByRole('button', { name: /Mostrar mais|Tentar de novo|Carregando/ })
const pertoDoFim = (page: Page) =>
  botaoDoFim(page).evaluate((botao) => window.scrollTo(0, window.scrollY + botao.getBoundingClientRect().top - window.innerHeight - 200))

test('a failure of the automatic load does not pull the page', async ({ page }) => {
  const rede = await simular(page)
  rede.falhar = true
  await pertoDoFim(page)
  const antes = await rolagem(page)

  await expect(page.getByRole('alert')).toBeAttached()
  await page.waitForFunction(() => new Promise((resolver) => requestAnimationFrame(() => requestAnimationFrame(() => resolver(true)))))

  expect(await rolagem(page)).toBe(antes)
  await expect(botaoDoFim(page)).not.toBeInViewport()
})

test('after "Tentar de novo" by touch or mouse the next pages still come alone', async ({ page }, info) => {
  const rede = await simular(page)
  rede.falhar = true
  rede.paginas = 3
  await pertoDoFim(page)
  await expect(page.getByRole('alert')).toBeAttached()
  rede.falhar = false
  const tentar = page.getByRole('button', { name: 'Tentar de novo' })

  if (info.project.name === 'celular') {
    await tentar.tap()
  } else {
    await tentar.click()
  }
  await expect(cartao(page, 25)).toBeAttached()
  await cartao(page, 25).scrollIntoViewIfNeeded()

  await expect(cartao(page, 41)).toBeAttached()
})

test('a keyboard focus on the button stops the automatic load and follows the last page', async ({ page }) => {
  const rede = await simular(page)
  rede.segurar = true
  await pertoDoFim(page)
  await expect(page.getByRole('button', { name: 'Carregando…' })).toBeAttached()

  await cartao(page, 20).getByRole('link', { name: /Cantina Aurora/ }).focus()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Carregando…' })).toBeFocused()
  rede.liberar()

  await expect(page.getByRole('listitem').filter({ has: cartao(page, 21) }).last()).toBeFocused()
})

test('a keyboard focus on the button keeps the next page waiting', async ({ page }) => {
  const rede = await simular(page)
  await cartao(page, 1).getByRole('link', { name: 'Pessoa 1' }).focus()
  await page.keyboard.press('Shift')
  await page.getByRole('button', { name: 'Mostrar mais' }).focus()

  await expect(page.getByRole('button', { name: 'Mostrar mais' })).toBeInViewport()
  await page.waitForTimeout(300)

  expect(rede.pedidos).toBe(1)
})

test('the feed recovers by itself when the connection comes back', async ({ page }) => {
  const rede = await simular(page)
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Ranking' }).click()
  rede.fora = true
  await page.context().setOffline(true)
  await page.clock.install({ time: Date.now() + 3_600_000 })
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Início' }).click()
  await expect(page.getByRole('alert')).toBeVisible()

  rede.fora = false
  await page.context().setOffline(false)

  await expect(cartao(page, 1)).toBeVisible()
})

test('going back with a failed next page keeps the place and asks nothing again', async ({ page }) => {
  const rede = await simular(page)
  rede.falhar = true
  await pertoDoFim(page)
  await expect(page.getByRole('alert')).toBeAttached()
  const link = cartao(page, 3).getByRole('link', { name: /Cantina Aurora/ })
  await link.scrollIntoViewIfNeeded()
  const antes = (await cartao(page, 3).boundingBox())!.y

  await link.click()
  await expect(page.getByRole('heading', { level: 1, name: 'Cantina Aurora' })).toBeVisible()
  await page.goBack()

  await expect(cartao(page, 3)).toBeAttached()
  await page.waitForFunction(() => new Promise((resolver) => setTimeout(() => resolver(true), 300)))
  expect(Math.abs((await cartao(page, 3).boundingBox())!.y - antes)).toBeLessThanOrEqual(2)
  await expect(page.getByRole('button', { name: 'Tentar de novo' })).toBeAttached()
  expect(rede.pedidos).toBe(2)
})

test('the connection coming back with a failed next page changes nothing', async ({ page }) => {
  const rede = await simular(page)
  rede.fora = true
  await page.context().setOffline(true)
  await pertoDoFim(page)
  await expect(page.getByRole('alert')).toBeAttached()
  await cartao(page, 3).scrollIntoViewIfNeeded()
  const antes = (await cartao(page, 3).boundingBox())!.y
  const pedidos = rede.pedidos

  rede.fora = false
  await page.context().setOffline(false)
  await page.waitForFunction(() => new Promise((resolver) => setTimeout(() => resolver(true), 500)))

  expect(rede.pedidos).toBe(pedidos)
  await expect(page.getByRole('alert')).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Tentar de novo' })).toBeAttached()
  expect(Math.abs((await cartao(page, 3).boundingBox())!.y - antes)).toBeLessThanOrEqual(2)
})
