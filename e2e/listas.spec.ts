import { expect, test, type Page } from '@playwright/test'
import { apiUrl, entrar, responder, simularLogin, simularMeuPerfil } from './simulacao.ts'

const restaurante = { id: 'r1', name: 'Cantina Aurora', neighborhood: 'Pinheiros', cuisine: { id: 1, name: 'Italiana' } }
const visita = (numero: number) => ({
  id: `v${numero}`,
  author: { username: 'bia', displayName: 'Bia Lopes', avatarColor: 1 },
  stars: 5,
  comment: `Visita ${numero}: a massa chega no ponto.`,
  dishes: [],
  createdAt: new Date().toISOString(),
})

async function simular(page: Page, quantos: number) {
  const rede = { fora: false, segurar: false, falharSeguinte: false, pedidos: 0, liberar: () => {} }
  await simularLogin(page)
  await simularMeuPerfil(page)
  await page.route(`${apiUrl}/api/profiles/bia`, (route) => responder(route, 200, { username: 'bia', displayName: 'Bia Lopes' }))
  await page.route(/\/api\/(restaurants|dishes)/, async (route) => {
    const url = new URL(route.request().url())
    const lista = url.pathname === '/api/restaurants' || url.pathname.endsWith('/visits')
    if (lista && route.request().method() === 'GET') {
      rede.pedidos++
      if (rede.segurar) {
        await new Promise<void>((resolver) => (rede.liberar = resolver))
      }
      if (rede.fora || (rede.falharSeguinte && url.searchParams.has('cursor'))) {
        await responder(route, 503, {})
        return
      }
    }
    if (url.pathname === '/api/restaurants') {
      const items = Array.from({ length: quantos }, (_, indice) => ({ ...restaurante, id: `r${indice}`, name: `Cantina ${indice}` }))
      await responder(route, 200, { items, page: 0, size: 20, totalItems: quantos, totalPages: 1 })
    } else if (url.pathname.endsWith('/dishes')) {
      await responder(route, 200, { items: [], page: 0, size: 20, totalItems: 0, totalPages: 0 })
    } else if (url.pathname.endsWith('/visits')) {
      const items = Array.from({ length: quantos }, (_, indice) => visita(indice + 1))
      await responder(route, 200, { items, nextCursor: quantos > 0 ? 'abc' : null })
    } else {
      await responder(route, 200, restaurante)
    }
  })
  await page.goto('/')
  await entrar(page)
  await expect(page.getByRole('heading', { level: 1, name: /provar hoje/ })).toBeVisible()
  return rede
}

const altura = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight)
const alturaDoAviso = async (page: Page) =>
  (await page.getByRole('alert').count()) === 0 ? 0 : (await page.getByRole('alert').boundingBox())!.height
const esperar = (page: Page) =>
  page.waitForFunction(() => new Promise((resolver) => setTimeout(() => resolver(true), 300)))
const irAte = async (page: Page, caminho: string) => {
  await page.evaluate((destino) => {
    window.history.pushState({}, '', destino)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, caminho)
}

for (const [rota, pronto] of [
  ['/buscar?q=can', (page: Page) => page.getByRole('heading', { level: 1, name: 'Buscar' })],
  ['/r/r1', (page: Page) => page.getByRole('region', { name: 'Quem já foi' })],
] as const) {
  for (const quantos of [0, 12]) {
    test(`trying again on ${rota} with ${quantos} cached items changes no height`, async ({ page }) => {
      await page.clock.install()
      const rede = await simular(page, quantos)
      await irAte(page, rota)
      await expect(pronto(page)).toBeVisible()
      await expect.poll(() => rede.pedidos).toBe(1)
      await esperar(page)
      await irAte(page, '/mapa')
      await expect(page.getByRole('heading', { level: 1, name: 'Meu mapa' })).toBeVisible()
      rede.fora = true
      await page.clock.fastForward(31_000)
      await page.goBack()
      const botao = page.getByRole('button', { name: 'Tentar de novo' })
      await expect(botao).toBeVisible()
      const primeiro = rota.startsWith('/r/')
        ? page.getByRole('region', { name: 'Quem já foi' }).getByRole('article').first()
        : page.getByRole('link', { name: /Cantina 0/ })
      if (quantos > 0) {
        expect(await altura(page)).toBeGreaterThan(page.viewportSize()!.height)
      }
      const antes = {
        pagina: await altura(page),
        aviso: await alturaDoAviso(page),
        item: quantos > 0 ? (await primeiro.boundingBox())!.y : 0,
      }
      const pedidos = rede.pedidos

      rede.segurar = true
      await botao.click()
      await expect.poll(() => rede.pedidos).toBe(pedidos + 1)
      await esperar(page)

      expect({
        pagina: await altura(page),
        aviso: await alturaDoAviso(page),
        item: quantos > 0 ? (await primeiro.boundingBox())!.y : 0,
      }).toEqual(antes)
      const tentando = page.getByRole('button', { name: 'Tentando de novo…' })
      await expect(tentando).toHaveAttribute('aria-disabled', 'true')
      rede.fora = false
      rede.segurar = false
      rede.liberar()
      await expect(tentando).toHaveCount(0)
    })
  }
}

for (const volta of ['the browser back', 'the connection']) {
  test(`"Quem já foi" with a failed next page does not move by ${volta}`, async ({ page }) => {
    const rede = await simular(page, 12)
    await irAte(page, '/r/r1')
    const quemJaFoi = page.getByRole('region', { name: 'Quem já foi' })
    rede.falharSeguinte = true
    await quemJaFoi.getByRole('button', { name: 'Ver mais visitas' }).click()
    await expect(quemJaFoi.getByRole('alert')).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    const link = quemJaFoi.getByRole('link', { name: 'Bia Lopes' }).last()
    const cartao = quemJaFoi.getByRole('article').last()
    const antes = (await cartao.boundingBox())!.y
    const pedidos = rede.pedidos
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0)

    if (volta === 'the connection') {
      await page.context().setOffline(true)
      await page.context().setOffline(false)
    } else {
      await link.click()
      await expect(page.getByRole('heading', { level: 1, name: 'Bia Lopes' })).toBeVisible()
      await page.goBack()
    }
    await expect(cartao).toBeAttached()
    await esperar(page)

    expect(Math.abs((await cartao.boundingBox())!.y - antes)).toBeLessThanOrEqual(1)
    expect(rede.pedidos).toBe(pedidos)
    await expect(quemJaFoi.getByRole('alert')).toBeVisible()
  })
}
