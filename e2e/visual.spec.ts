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

test('at 320px no screen with data scrolls sideways', async ({ page }) => {
  await preparar(page)
  await page.setViewportSize({ width: 320, height: 800 })

  for (const rota of ['/', '/r/r1', '/nova-visita', '/perfil', '/buscar']) {
    await page.goto(rota)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth), rota).toBeLessThanOrEqual(320)
  }
})
