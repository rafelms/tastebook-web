import { expect, test, type Locator, type Page } from '@playwright/test'
import { apiUrl, perfilDaAna, responder, sessaoFalsa, simularMeuPerfil, supabaseUrl, visitaDoFeed } from './simulacao.ts'

const aviso = 'Estamos acordando a cozinha. Pode levar um minutinho.'
const restaurante = {
  id: 'r1',
  name: 'Cantina Aurora',
  neighborhood: 'Pinheiros',
  address: 'Rua A, 1',
  cuisine: { name: 'Italiana' },
  city: { name: 'Palmas', state: 'TO' },
  rating: 87,
  ratingCount: 3,
}
const prato = { id: 'p1', name: 'Tagliatelle ao ragu', rating: 87, ratingCount: 3 }

function segurador() {
  let soltar = () => {}
  const espera = new Promise<void>((resolver) => (soltar = resolver))
  return { espera, soltar: () => soltar() }
}

async function preparar(page: Page, { comSessao = true, meuPerfil = perfilDaAna as unknown } = {}) {
  const app = segurador()
  const perfil = segurador()
  const dados = segurador()
  const pedidos: string[] = []
  if (comSessao) {
    await page.addInitScript((sessao) => localStorage.setItem('sb-127-auth-token', sessao), JSON.stringify(sessaoFalsa()))
  }
  await page.route('**/assets/*.js', async (route) => {
    await app.espera
    await route.continue()
  })
  await simularMeuPerfil(page, meuPerfil)
  await page.route(`${apiUrl}/api/**`, async (route) => {
    const url = new URL(route.request().url())
    if (route.request().method() !== 'OPTIONS') {
      pedidos.push(url.pathname + url.search)
    }
    if (url.pathname === '/api/me') {
      await perfil.espera
      await route.fallback()
      return
    }
    await dados.espera
    if (url.pathname === '/api/feed') {
      await responder(route, 200, { items: [visitaDoFeed, { ...visitaDoFeed, id: 'feed-2' }] })
    } else if (url.pathname === '/api/restaurants') {
      await responder(route, 200, { items: [restaurante, { ...restaurante, id: 'r2' }], page: 0, size: 20, totalItems: 2, totalPages: 1 })
    } else if (url.pathname.startsWith('/api/profiles/')) {
      await responder(route, 200, { username: 'bia', displayName: 'Bia Lopes' })
    } else if (url.pathname.endsWith('/dishes')) {
      await responder(route, 200, { items: [prato], page: 0, size: 20, totalItems: 1, totalPages: 1 })
    } else if (url.pathname.endsWith('/ratings') || url.pathname.endsWith('/visits')) {
      await responder(route, 200, { items: [] })
    } else {
      await responder(route, 200, restaurante)
    }
  })
  return { app, perfil, dados, pedidos }
}

const logo = (page: Page) => page.locator('[data-slot="logo"]').filter({ visible: true }).first()
const caixaDoLogo = async (page: Page) => {
  const { x, y } = (await logo(page).boundingBox())!
  return { x: Math.round(x), y: Math.round(y) }
}

const bloco = (page: Page) => page.getByRole('main').locator('[data-slot="skeleton"]')
const linhaDoEsqueleto = (page: Page) => page.getByRole('main').locator('[data-slot="linha-do-esqueleto"]')
const doEsqueletoDoFeed = (page: Page) => page.getByRole('status').filter({ hasText: 'Carregando o feed…' }).locator('[data-slot="visita-do-esqueleto"]')

const rotas = [
  {
    rota: '/',
    esqueleto: 'Carregando o feed…',
    pronto: (page: Page) => page.getByRole('article').first(),
    antes: (page: Page) => [doEsqueletoDoFeed(page).nth(0), doEsqueletoDoFeed(page).nth(1)],
    depois: (page: Page) => [page.getByRole('article').nth(0), page.getByRole('article').nth(1)],
  },
  {
    rota: '/buscar?q=can',
    esqueleto: 'Buscando restaurantes…',
    pronto: (page: Page) => page.getByRole('article').first(),
    antes: (page: Page) => [linhaDoEsqueleto(page).nth(0), linhaDoEsqueleto(page).nth(1)],
    depois: (page: Page) => [page.getByRole('article').nth(0), page.getByRole('article').nth(1)],
  },
  {
    rota: '/r/r1',
    esqueleto: 'Carregando restaurante…',
    pronto: (page: Page) => page.getByRole('heading', { level: 1, name: 'Cantina Aurora' }),
    antes: (page: Page) => [bloco(page).nth(0), bloco(page).nth(3), bloco(page).nth(5)],
    depois: (page: Page) => [
      page.getByRole('heading', { level: 1 }),
      page.getByRole('region', { name: 'Nota do restaurante' }),
      page.getByRole('link', { name: 'Registrar visita' }).last(),
    ],
  },
  {
    rota: '/perfil',
    esqueleto: 'Carregando perfil…',
    pronto: (page: Page) => page.getByRole('button', { name: 'Editar perfil' }),
    antes: (page: Page) => [
      page.getByRole('main').locator('[data-slot="topo"] [data-slot="skeleton"], [data-slot="topo"] [data-slot="avatar"]').first(),
      page.getByRole('main').locator('[data-slot="card"]').first(),
    ],
    depois: (page: Page) => [page.getByRole('region', { name: 'Ana Silva' }), page.getByRole('main').locator('[data-slot="card"]').first()],
  },
  {
    rota: '/u/bia',
    esqueleto: 'Carregando perfil…',
    pronto: (page: Page) => page.getByRole('heading', { level: 1, name: 'Bia Lopes' }),
    antes: (page: Page) => [page.getByRole('main').locator('[data-slot="topo"] [data-slot="skeleton"]').first()],
    depois: (page: Page) => [page.getByRole('region', { name: 'Bia Lopes' })],
  },
]

const topos = (blocos: Locator[]) => Promise.all(blocos.map(async (alvo) => Math.round((await alvo.boundingBox())!.y)))

for (const { rota, esqueleto, pronto, antes, depois } of rotas) {
  test(`loading ${rota} goes from the static page to the content without moving`, async ({ page }, info) => {
    await page.addInitScript(() => {
      const janela = window as unknown as { deslocamento: number }
      janela.deslocamento = 0
      new PerformanceObserver((lista) => {
        for (const entrada of lista.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) {
          janela.deslocamento += entrada.hadRecentInput ? 0 : entrada.value
        }
      }).observe({ type: 'layout-shift', buffered: true })
    })
    const rede = await preparar(page)

    await page.goto(rota, { waitUntil: 'commit' })
    await expect(page.locator('[data-estrutura-inicial="app"]')).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    const estatico = await caixaDoLogo(page)
    rede.app.soltar()
    const texto = page.getByText(esqueleto)
    await expect(texto).toBeAttached()
    await expect(page.getByRole('navigation', { name: 'Principal' }).filter({ visible: true })).toBeVisible()
    expect(await caixaDoLogo(page)).toEqual(estatico)
    await expect.poll(() => rede.pedidos).toEqual(['/api/me'])
    const no = await texto.elementHandle()
    const conferindo = await topos(antes(page))

    rede.perfil.soltar()
    if (rota !== '/perfil') {
      await expect.poll(() => rede.pedidos.length).toBeGreaterThan(1)
    }
    expect(await no!.evaluate((elemento) => elemento.isConnected)).toBe(true)
    expect(await topos(antes(page)).catch(() => conferindo)).toEqual(conferindo)

    rede.dados.soltar()
    await expect(pronto(page)).toBeVisible()
    expect(await caixaDoLogo(page)).toEqual(estatico)
    const final = await topos(depois(page))
    const saltos = final.map((y, indice) => y - conferindo[indice]!)
    console.log(`MEDIDA ${info.project.name} ${rota} blocos=${saltos.join(',')}px`)
    for (const salto of saltos) {
      expect(Math.abs(salto)).toBeLessThanOrEqual(2)
    }
    const deslocamento = await page.evaluate(() => (window as unknown as { deslocamento: number }).deslocamento)
    console.log(`MEDIDA ${info.project.name} ${rota} layout-shift=${deslocamento.toFixed(4)}`)
    expect(deslocamento).toBeLessThan(0.1)
  })
}

test('a visitor goes from the static page to the sign in without seeing the app', async ({ page }) => {
  const rede = await preparar(page, { comSessao: false })

  await page.goto('/', { waitUntil: 'commit' })
  await expect(page.locator('[data-estrutura-inicial="simples"]')).toBeVisible()
  await expect(page.locator('[data-estrutura-inicial="app"]')).toBeHidden()
  await page.evaluate(() => document.fonts.ready)
  const estatico = await caixaDoLogo(page)
  rede.app.soltar()

  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible()
  await expect(page.getByRole('navigation')).toHaveCount(0)
  expect(await caixaDoLogo(page)).toEqual(estatico)
  expect(rede.pedidos).toEqual([])
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('shows no skeleton that would never leave', async ({ page }) => {
    await page.goto('/')

    await expect(page.locator('[data-estrutura-inicial="app"]')).toBeHidden()
    await expect(page.locator('[data-estrutura-inicial="simples"]')).toBeHidden()
  })
})

for (const rota of ['/', '/r/r1', '/nova-visita']) {
  test(`the long wait warning on ${rota} appears at 5 seconds, moves nothing and leaves`, async ({ page }) => {
    await page.clock.install()
    const rede = await preparar(page)
    rede.app.soltar()
    await page.goto(rota)
    const principal = page.getByRole('main')
    await expect(principal).toBeVisible()
    await page.clock.runFor(1000)
    const antes = await principal.boundingBox()

    await page.clock.runFor(3000)
    await expect(page.getByText(aviso)).toHaveCount(0)
    await page.clock.runFor(1500)

    const texto = page.getByText(aviso)
    await expect(texto).toBeVisible()
    expect(await principal.boundingBox()).toEqual(antes)
    const caixa = (await texto.boundingBox())!
    expect(caixa.x).toBeGreaterThanOrEqual(0)
    expect(caixa.x + caixa.width).toBeLessThanOrEqual(page.viewportSize()!.width)
    expect(caixa.y + caixa.height).toBeLessThan(page.viewportSize()!.height / 3)

    rede.perfil.soltar()
    rede.dados.soltar()
    await expect(texto).toHaveCount(0)
  })
}

test('tapping "Início" on the home asks once for the first page', async ({ page }) => {
  const rede = await preparar(page)
  rede.app.soltar()
  rede.perfil.soltar()
  rede.dados.soltar()
  await page.goto('/')
  await expect(page.getByRole('article').first()).toBeVisible()
  const antes = rede.pedidos.filter((pedido) => pedido.startsWith('/api/feed')).length
  const inicio = page.getByRole('navigation', { name: 'Principal' }).filter({ visible: true }).getByRole('link', { name: 'Início' })

  await inicio.click()

  await expect.poll(() => rede.pedidos.filter((pedido) => pedido.startsWith('/api/feed')).length).toBe(antes + 1)
  await expect(page.getByRole('article').first()).toBeVisible()
})

test('with reduced motion the spinner and the skeleton do not move', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const rede = await preparar(page)
  rede.app.soltar()
  await page.goto('/nova-visita')
  const spinner = page.locator('[data-slot="spinner"]')
  await expect(spinner).toBeVisible()
  await expect(page.getByText('Carregando…')).toBeVisible()
  expect(await spinner.evaluate((elemento) => getComputedStyle(elemento).animationName)).toBe('none')
})

async function abrirFeed(page: Page, itens: number) {
  const rede = await preparar(page)
  rede.app.soltar()
  rede.perfil.soltar()
  const estado = { falhar: false, nova: false, pedidos: [] as string[] }
  await page.route(`${apiUrl}/api/feed**`, async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await responder(route, 204)
      return
    }
    const url = new URL(route.request().url())
    estado.pedidos.push(url.search)
    if (estado.falhar) {
      await responder(route, 503, {})
      return
    }
    const seguinte = url.searchParams.has('cursor')
    const items = Array.from({ length: itens }, (_, indice) => ({ ...visitaDoFeed, id: `${seguinte ? 'b' : 'a'}${indice}` }))
    if (estado.nova) {
      items.unshift({ ...visitaDoFeed, id: 'nova', comment: 'A visita nova.' })
    }
    await responder(route, 200, { items, nextCursor: seguinte ? null : 'abc' })
  })
  await page.goto('/')
  await expect(page.getByRole('article').first()).toBeVisible()
  const inicio = page.getByRole('navigation', { name: 'Principal' }).filter({ visible: true }).getByRole('link', { name: 'Início' })
  return { estado, inicio }
}

test('"Tentar de novo" of the update brings the new visit to a person who scrolled a little', async ({ page }) => {
  const { estado, inicio } = await abrirFeed(page, 6)
  estado.falhar = true
  await inicio.click()
  const botao = page.getByRole('button', { name: 'Tentar de novo' })
  await expect(botao).toBeVisible()
  await page.evaluate(() => window.scrollTo(0, 100))
  estado.falhar = false
  estado.nova = true

  await botao.click()

  await expect(page.getByText('A visita nova.')).toBeAttached()
})

test('"Início" with several pages and the screen scrolled goes to the top and asks only the first page', async ({ page }) => {
  const { estado, inicio } = await abrirFeed(page, 6)
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expect.poll(() => estado.pedidos.length).toBe(2)
  await expect(page.getByRole('article')).toHaveCount(12)
  estado.pedidos.length = 0
  estado.nova = true

  await inicio.click()

  await expect(page.getByText('A visita nova.')).toBeAttached()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  expect(estado.pedidos.filter((busca) => !busca.includes('cursor'))).toHaveLength(1)
})

for (const [quem, meuPerfil] of [
  ['an admin', { ...perfilDaAna, admin: true }],
  ['a person without city', { ...perfilDaAna, city: undefined }],
  ['a person with city', perfilDaAna],
] as const) {
  test(`nothing that can be touched on /perfil changes place for ${quem}`, async ({ page }, info) => {
    const rede = await preparar(page, { meuPerfil })
    rede.app.soltar()
    rede.dados.soltar()
    await page.goto('/perfil')
    await expect(page.getByText('Carregando perfil…')).toBeAttached()
    await page.evaluate(() => {
      const janela = window as unknown as { lugares: Record<string, number[]> }
      janela.lugares = {}
      const anotar = () => {
        for (const controle of Array.from(document.querySelectorAll<HTMLElement>('main a, main button, main label'))) {
          const nome = controle.textContent!.trim()
          const y = Math.round(controle.getBoundingClientRect().top + window.scrollY)
          const vistos = (janela.lugares[nome] ??= [])
          if (!vistos.includes(y)) {
            vistos.push(y)
          }
        }
        requestAnimationFrame(anotar)
      }
      anotar()
    })
    await page.waitForTimeout(100)

    rede.perfil.soltar()
    await expect(page.getByRole('button', { name: 'Editar perfil' })).toBeVisible()
    await expect(page.getByRole('radio', { name: 'Escuro' })).toBeAttached()
    await page.waitForTimeout(100)

    const lugares = await page.evaluate(() => (window as unknown as { lugares: Record<string, number[]> }).lugares)
    console.log(`MEDIDA ${info.project.name} /perfil ${quem} ${JSON.stringify(lugares)}`)
    expect(Object.keys(lugares)).toContain('Escuro')
    expect(Object.entries(lugares).filter(([, vistos]) => vistos.length > 1)).toEqual([])
  })
}

test('the region of the long wait warning is there before it, taking no space and no touch', async ({ page }) => {
  const rede = await preparar(page)
  rede.app.soltar()
  await page.goto('/')
  await expect(page.getByRole('main')).toBeVisible()
  const regiao = page.locator('[data-slot="espera-longa"]')

  await expect(regiao).not.toHaveCSS('display', 'none')
  await expect(regiao).toHaveCSS('visibility', 'visible')
  await expect(regiao).toHaveCSS('height', '0px')
  await expect(regiao).toHaveCSS('pointer-events', 'none')
})

for (const rota of ['/', '/entrar', '/cadastro']) {
  test(`the long wait warning on ${rota} is centred on the content`, async ({ page }) => {
    await page.clock.install()
    if (rota === '/entrar') {
      const vencida = { ...sessaoFalsa(), expires_at: Math.floor(Date.now() / 1000) - 60 }
      await page.addInitScript((sessao) => localStorage.setItem('sb-127-auth-token', sessao), JSON.stringify(vencida))
      await page.route(`${supabaseUrl}/auth/v1/token**`, () => new Promise(() => {}))
    }
    const rede = await preparar(page, { comSessao: rota !== '/entrar' })
    rede.app.soltar()
    await page.goto(rota)
    await expect(page.getByRole('main')).toBeVisible()
    await page.clock.runFor(5500)
    const texto = page.getByText(aviso)
    await expect(texto).toBeVisible()

    const centro = await texto.evaluate((elemento) => {
      const caixa = elemento.getBoundingClientRect()
      return caixa.left + caixa.width / 2
    })
    const doConteudo = await page.getByRole('main').evaluate((elemento) => {
      const caixa = elemento.getBoundingClientRect()
      const { paddingLeft, paddingRight } = getComputedStyle(elemento)
      return (caixa.left + parseFloat(paddingLeft) + caixa.right - parseFloat(paddingRight)) / 2
    })

    expect(Math.abs(centro - doConteudo)).toBeLessThanOrEqual(1)
  })
}
