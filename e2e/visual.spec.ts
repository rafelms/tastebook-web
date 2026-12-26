import { expect, test, type Locator, type Page } from '@playwright/test'
import { apiUrl, perfilDaAna, responder, sessaoFalsa, simularMeuPerfil, visitaDoFeed } from './simulacao.ts'

const restaurante = { id: 'r1', name: 'Cantina Aurora', address: 'Rua A, 1', neighborhood: 'Centro', rating: 87, ratingCount: 3 }
const temas = ['claro', 'escuro'] as const

async function preparar(page: Page, { tema = 'claro', perfil = perfilDaAna as unknown } = {}) {
  await page.addInitScript(
    ([sessao, escolha]) => {
      localStorage.setItem('sb-127-auth-token', sessao!)
      localStorage.setItem('tastebook:tema', escolha!)
    },
    [JSON.stringify(sessaoFalsa()), tema],
  )
  await simularMeuPerfil(page, perfil)
  await page.route(`${apiUrl}/api/feed**`, (route) =>
    responder(route, 200, { items: Array.from({ length: 8 }, (_, indice) => ({ ...visitaDoFeed, id: `v${indice}` })) }),
  )
  await page.route(`${apiUrl}/api/restaurants/r1**`, (route) => {
    const caminho = new URL(route.request().url()).pathname
    if (caminho.endsWith('/dishes')) {
      return responder(route, 200, { items: [], page: 0, size: 20, totalItems: 0, totalPages: 0 })
    }
    return responder(route, 200, caminho.endsWith('/visits') ? { items: [] } : restaurante)
  })
}

const estilo = (alvo: Locator) =>
  alvo.evaluate((elemento) => {
    const calculado = getComputedStyle(elemento)
    return {
      cor: calculado.color,
      fundo: calculado.backgroundColor,
      borda: calculado.borderTopColor,
      desfoque: calculado.backdropFilter,
    }
  })

const canais = (cor: string) => cor.match(/[\d.]+/g)!.map(Number)
const opaca = (cor: string) => cor.startsWith('rgb(')

function luminancia(cor: string) {
  const [r, g, b] = canais(cor)
    .slice(0, 3)
    .map((canal) => {
      const valor = canal / 255
      return valor <= 0.04045 ? valor / 12.92 : ((valor + 0.055) / 1.055) ** 2.4
    })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

function contraste(a: string, b: string) {
  const [claro, escuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x)
  return (claro! + 0.05) / (escuro! + 0.05)
}

function superficiesDeVidro(page: Page, celular: boolean) {
  const principal = celular
    ? page.getByRole('navigation', { name: 'Principal' }).getByRole('list')
    : page.locator('[data-slot="menu-lateral"]')
  return celular ? [principal, page.getByRole('button', { name: 'Voltar' })] : [principal]
}

test('with more contrast the glass is opaque and has an edge', async ({ page }, info) => {
  await page.emulateMedia({ contrast: 'more' })
  await preparar(page)
  await page.goto('/r/r1')

  for (const superficie of superficiesDeVidro(page, info.project.name === 'celular')) {
    const { cor, fundo, borda, desfoque } = await estilo(superficie)
    expect(opaca(fundo)).toBe(true)
    expect(borda).toBe(cor)
    expect(desfoque).toBe('none')
    expect(contraste(cor, fundo)).toBeGreaterThanOrEqual(4.5)
  }
})

test('with less transparency the glass is opaque', async ({ page }, info) => {
  const sessao = await page.context().newCDPSession(page)
  await sessao.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] })
  await preparar(page, { tema: 'escuro' })
  await page.goto('/r/r1')

  for (const superficie of superficiesDeVidro(page, info.project.name === 'celular')) {
    const { fundo, desfoque } = await estilo(superficie)
    expect(opaca(fundo)).toBe(true)
    expect(desfoque).toBe('none')
  }
})

for (const tema of temas) {
  test(`the coloured top of the home has readable text in the ${tema} theme`, async ({ page }) => {
    await preparar(page, { tema })
    await page.goto('/')
    const topo = page.locator('main [data-slot="topo"]')

    const { cor, fundo } = await estilo(topo)
    const forma = await estilo(topo.locator('[data-slot="forma-do-topo"] svg'))

    expect(contraste(cor, fundo)).toBeGreaterThanOrEqual(4.5)
    expect(contraste(cor, forma.cor)).toBeGreaterThanOrEqual(4.5)
  })
}

async function simularTextosLongos(page: Page) {
  const palavra = 'Pneumoultramicroscopicossilicovulcanocon'.padEnd(45, 'x')
  const autor = { username: 'bia', displayName: 'Bia'.repeat(20), avatarColor: 1 }
  const longo = { ...restaurante, name: palavra, address: palavra, neighborhood: palavra, cuisine: { id: 1, name: palavra } }
  const pagina = (items: unknown[]) => ({ items, page: 0, size: 20, totalItems: items.length, totalPages: 1 })
  const prato = { id: 'p1', name: palavra, rating: 91, ratingCount: 12, addedBy: { ...autor, displayName: palavra } }
  const nota = { id: 'p1', name: palavra, score: 95 }
  const visita = { id: 'v1', author: autor, stars: 5, comment: palavra, dishes: [nota], createdAt: new Date().toISOString() }
  await page.route(/\/api\/restaurants\?/, (route) => responder(route, 200, pagina([longo])))
  await page.route(/\/api\/restaurants\/r1$/, (route) => responder(route, 200, longo))
  await page.route(/\/api\/restaurants\/r1\/dishes/, (route) => responder(route, 200, pagina([prato])))
  await page.route(/\/api\/dishes\/p1\/ratings/, (route) =>
    responder(route, 200, { items: [{ id: 'a1', author: autor, score: 95, comment: palavra }], nextCursor: null }),
  )
  await page.route(/\/api\/restaurants\/r1\/visits/, (route) => responder(route, 200, { items: [visita], nextCursor: null }))
  return palavra
}

test('at 320px no screen with data scrolls sideways', async ({ page }) => {
  await preparar(page)
  const palavra = await simularTextosLongos(page)
  await page.setViewportSize({ width: 320, height: 800 })
  const semRolagemLateral = async (onde: string) =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth), onde).toBeLessThanOrEqual(320)

  await page.goto('/')
  await expect(page.getByRole('article').first()).toBeVisible()
  await semRolagemLateral('/')

  await page.goto('/perfil')
  await expect(page.getByRole('button', { name: 'Editar perfil' })).toBeVisible()
  await semRolagemLateral('/perfil')

  await page.goto('/buscar?q=pne')
  await expect(page.getByRole('link', { name: palavra })).toBeVisible()
  await semRolagemLateral('/buscar')

  await page.goto('/r/r1')
  await expect(page.getByRole('region', { name: 'Quem já foi' }).getByRole('article')).toBeVisible()
  await expect(page.getByRole('list', { name: /Avaliações de/ })).toBeVisible()
  await semRolagemLateral('/r/r1')
  const linksDoAutor = page.locator('main a[href="/u/bia"]')
  await expect(linksDoAutor).not.toHaveCount(0)
  const vazando = await linksDoAutor.evaluateAll(
    (links) => links.filter((link) => link.getBoundingClientRect().right > link.closest('article')!.getBoundingClientRect().right).length,
  )
  expect(vazando).toBe(0)

  await page.goto('/nova-visita')
  await page.getByRole('searchbox', { name: 'Busque pelo nome ou bairro' }).fill('pne')
  await page.getByRole('button', { name: new RegExp(palavra) }).click()
  await page.getByRole('combobox', { name: 'Nome do prato 1' }).fill('x'.repeat(80))
  await expect(page.getByRole('option', { name: /Cadastrar/ })).toBeVisible()
  await semRolagemLateral('/nova-visita')
})
