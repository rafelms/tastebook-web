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

async function abrirPerfil(page: Page, admin: boolean) {
  await simularLogin(page)
  await simularMeuPerfil(page, { ...perfilDaAna, admin })
  await page.goto('/perfil')
  await entrar(page)
  await expect(page.getByRole('heading', { level: 1, name: perfilDaAna.displayName })).toBeVisible()
}

test('an admin creates, edits, hides and reactivates a restaurant', async ({ page }) => {
  const envios = await simularRestaurantes(page)
  await abrirPerfil(page, true)

  await page.getByRole('link', { name: 'Restaurantes' }).click()
  await expect(page.getByText('Nada por aqui ainda.')).toBeVisible()
  await page.getByRole('link', { name: 'Novo restaurante' }).click()

  await page.getByLabel('Nome').fill('Cantina da Orla')
  await page.getByLabel('Endereço').fill('Av. Parque, 10')
  await page.getByLabel('Bairro').fill('Graciosa')
  await page.getByRole('combobox', { name: 'Cidade' }).fill('pal')
  await page.getByRole('option', { name: 'Palmas, TO' }).click()
  await page.getByLabel('Tipo de comida').selectOption('Peixes')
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

test('who is not admin sees no item and gets page not found', async ({ page }) => {
  await abrirPerfil(page, false)
  await expect(page.getByRole('link', { name: 'Restaurantes' })).toHaveCount(0)

  await page.goto('/equipe/restaurantes')

  await expect(page.getByRole('heading', { level: 1, name: 'Página não encontrada' })).toBeVisible()
})

function restauranteDeTeste(numero: number, status = 'active') {
  return {
    id: `r${numero}`,
    name: `Restaurante ${numero}`,
    address: 'Av. Parque, 10',
    neighborhood: 'Graciosa',
    city: palmas,
    cuisine: cozinhas[0],
    lat: -10.184,
    lng: -48.333,
    status,
  }
}

async function simularListaLonga(
  page: Page,
  respostaDaEscrita: { status: number; detail?: string; errors?: Record<string, string> },
  oculto = 20,
) {
  const restaurantes = Array.from({ length: 20 }, (_, indice) => restauranteDeTeste(indice + 1, indice === oculto - 1 ? 'hidden' : 'active'))
  await page.route(`${apiUrl}/api/cuisines**`, (route) => responder(route, 200, { items: cozinhas }))
  await page.route(/\/api\/admin\/restaurants/, async (route) => {
    if (route.request().method() === 'GET') {
      await responder(route, 200, { items: restaurantes, page: 0, size: 20, totalItems: 20, totalPages: 1 })
      return
    }
    const { status, ...problema } = respostaDaEscrita
    await responder(route, status, status === 200 ? restaurantes[19] : { status, ...problema })
  })
  await abrirPerfil(page, true)
  await page.getByRole('link', { name: 'Restaurantes' }).click()
  await expect(page.getByRole('article')).toHaveCount(20)
}

const abrirUltimo = (page: Page) => page.getByRole('link', { name: 'Editar Restaurante 20' }).click()

test('a long list keeps the form title and the saved notice on screen', async ({ page }) => {
  await simularListaLonga(page, { status: 200 })

  await abrirUltimo(page)
  await expect(page.getByRole('heading', { level: 1, name: 'Editar restaurante' })).toBeInViewport()
  await page.getByLabel('Bairro').fill('Centro')
  await page.getByRole('button', { name: 'Salvar' }).click()

  await expect(page.getByText('Alterações salvas.')).toBeInViewport()
})

test('a long list keeps the reactivation notice on screen', async ({ page }) => {
  await simularListaLonga(page, { status: 200 })

  await page.getByRole('button', { name: 'Reativar Restaurante 20' }).click()

  await expect(page.getByText('Restaurante reativado.')).toBeInViewport()
})

test('a long list keeps the reactivation error on screen', async ({ page }) => {
  await simularListaLonga(page, { status: 409, detail: 'Já existe um restaurante igual' })

  await page.getByRole('button', { name: 'Reativar Restaurante 20' }).click()

  await expect(page.getByRole('alert')).toBeInViewport()
})

test('a field refused by the API gets the focus and comes into view', async ({ page }) => {
  await simularListaLonga(page, { status: 400, errors: { name: 'Nome não aceito' } })
  await abrirUltimo(page)
  await page.getByLabel('Bairro').fill('Centro')

  await page.getByRole('button', { name: 'Salvar' }).click()

  await expect(page.getByLabel('Nome')).toBeFocused()
  await expect(page.getByText('Nome não aceito')).toBeInViewport()
})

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
  await abrirPerfil(page, true)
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
  await page.getByLabel('Bairro').fill('Graciosa')
  await page.getByRole('combobox', { name: 'Cidade' }).fill('pal')
  await page.getByRole('option', { name: 'Palmas, TO' }).click()
  await page.getByLabel('Tipo de comida').selectOption('Peixes')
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

test('without connection, hiding says so and can be cancelled', async ({ page }) => {
  const { rede, mudarRede } = await simularRede(page)
  await page.getByRole('link', { name: 'Restaurantes' }).click()
  await page.getByRole('button', { name: 'Ocultar Restaurante 1' }).click()
  await mudarRede(true)
  const dialogo = page.getByRole('alertdialog')

  await dialogo.getByRole('button', { name: 'Ocultar' }).click()

  await expect(dialogo.getByRole('alert')).toContainText(semConexao)
  await dialogo.getByRole('button', { name: 'Cancelar' }).click()
  await expect(dialogo).toHaveCount(0)
  await mudarRede(false)
  await page.waitForTimeout(1500)
  expect(rede.envios).toBe(0)
})

test('without connection, the list says so and loads by itself when it returns', async ({ page }) => {
  const { mudarRede } = await simularRede(page)
  await mudarRede(true)

  await page.getByRole('link', { name: 'Restaurantes' }).click()

  await expect(page.getByRole('alert')).toContainText(semConexao)
  await mudarRede(false)
  await expect(page.getByRole('article', { name: 'Restaurante 1' })).toBeVisible()
})

async function focoCoberto(page: Page) {
  return page.evaluate(() => {
    const alvo = document.activeElement
    if (!alvo || alvo === document.body || alvo.closest('nav')) {
      return null
    }
    const anel = 5
    const caixa = (alvo instanceof HTMLInputElement && alvo.type === 'radio' ? (alvo.labels?.[0] ?? alvo) : alvo).getBoundingClientRect()
    const barra = Array.from(document.querySelectorAll('nav[aria-label="Principal"] ul'))
      .map((lista) => lista.getBoundingClientRect())
      .find((retangulo) => retangulo.height > 0 && retangulo.bottom > innerHeight - 40)
    const limite = barra?.top ?? innerHeight
    const teto = Math.max(0, ...Array.from(document.querySelectorAll('[data-aviso-fixo]'), (fixo) => fixo.getBoundingClientRect().bottom))
    const coberto = caixa.bottom + anel > limite + 0.5 || caixa.top - anel < teto - 0.5
    return coberto ? `${alvo.getAttribute('aria-label') ?? alvo.getAttribute('name') ?? alvo.textContent}: ${Math.round(caixa.top)}-${Math.round(caixa.bottom)} de ${Math.round(teto)}-${Math.round(limite)}` : null
  })
}

async function percorrer(page: Page, tecla: 'Tab' | 'Shift+Tab' | 'ArrowDown', passos: number) {
  const cobertos: string[] = []
  for (let passo = 0; passo < passos; passo++) {
    await page.keyboard.press(tecla)
    const coberto = await focoCoberto(page)
    if (coberto) {
      cobertos.push(coberto)
    }
  }
  return cobertos
}

for (const altura of [812, 500]) {
  test(`keyboard focus is never under the fixed bars at ${altura}px`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: altura })
    await simularListaLonga(page, { status: 200 })

    expect(await percorrer(page, 'Tab', 30)).toEqual([])
    expect(await percorrer(page, 'Shift+Tab', 25)).toEqual([])
    await page.getByRole('button', { name: 'Reativar Restaurante 20' }).click()
    await expect(page.getByText('Restaurante reativado.')).toBeVisible()
    expect(await percorrer(page, 'Shift+Tab', 8)).toEqual([])
    await page.getByRole('link', { name: 'Novo restaurante' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Novo restaurante' })).toBeVisible()
    expect(await percorrer(page, 'Tab', 10)).toEqual([])
    expect(await percorrer(page, 'Shift+Tab', 8)).toEqual([])
  })
}

test('the focused button stays above the bar when an error appears over it', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.route(`${apiUrl}/api/cuisines**`, (route) => responder(route, 200, { items: cozinhas }))
  await page.route(`${apiUrl}/api/cities**`, (route) => responder(route, 200, { items: [palmas] }))
  await page.route(/\/api\/admin\/restaurants/, async (route) => {
    const pedido = route.request()
    if (pedido.method() !== 'GET' || new URL(pedido.url()).searchParams.get('page') === '1') {
      await responder(route, 503, { status: 503 })
      return
    }
    const items = Array.from({ length: 20 }, (_, indice) => restauranteDeTeste(indice + 1))
    await responder(route, 200, { items, page: 0, size: 20, totalItems: 40, totalPages: 2 })
  })
  await abrirPerfil(page, true)
  await page.getByRole('link', { name: 'Restaurantes' }).click()

  await page.getByRole('button', { name: 'Mostrar mais' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Tentar de novo' })).toBeFocused()
  await expect.poll(() => focoCoberto(page)).toBeNull()

  await page.getByRole('link', { name: 'Novo restaurante' }).click()
  await preencherFormulario(page)
  await page.getByRole('button', { name: 'Salvar' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Salvar' })).toBeFocused()
  await expect.poll(() => focoCoberto(page)).toBeNull()
})

for (const altura of [812, 500]) {
  for (const falha of ['the server', 'the connection']) {
    test(`a reactivation refused by ${falha} leaves the button uncovered at ${altura}px`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: altura })
      await simularListaLonga(page, { status: 503 }, 10)
      if (falha === 'the connection') {
        await page.route(/\/api\/admin\/restaurants\/r/, (route) => route.abort('internetdisconnected'))
      }
      const botao = page.getByRole('button', { name: 'Reativar Restaurante 10' })

      for (const posicao of ['start', 'end'] as const) {
        await botao.evaluate((elemento, bloco) => elemento.scrollIntoView({ block: bloco }), posicao)
        await botao.focus()
        await page.keyboard.press('Enter')

        await expect(page.getByRole('alert')).toBeVisible()
        await expect(botao).toBeFocused()
        await expect.poll(() => focoCoberto(page)).toBeNull()
      }
    })
  }

  test(`keyboard focus in the profile is never under the bar at ${altura}px`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: altura })
    await abrirPerfil(page, true)

    expect(await percorrer(page, 'Tab', 14)).toEqual([])
    expect(await percorrer(page, 'Shift+Tab', 12)).toEqual([])
    await page.getByRole('button', { name: 'Editar perfil' }).click()
    expect(await percorrer(page, 'Tab', 14)).toEqual([])
    expect(await percorrer(page, 'Shift+Tab', 12)).toEqual([])
    await page.getByRole('radio').first().focus()
    expect(await percorrer(page, 'ArrowDown', 8)).toEqual([])
  })
}

for (const altura of [812, 500]) {
  test(`a successful reactivation leaves the button uncovered at ${altura}px`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: altura })
    await simularListaLonga(page, { status: 200 }, 10)
    const botao = page.getByRole('button', { name: 'Reativar Restaurante 10' })

    for (const posicao of ['start', 'end'] as const) {
      await botao.evaluate((elemento, bloco) => elemento.scrollIntoView({ block: bloco }), posicao)
      await botao.focus()
      await page.keyboard.press('Enter')

      await expect(page.getByText('Restaurante reativado.')).toBeVisible()
      await expect(botao).toBeFocused()
      await expect.poll(() => focoCoberto(page)).toBeNull()
      await expect(page.getByText('Restaurante reativado.')).toHaveCount(0, { timeout: 6000 })
    }
  })

  test(`hiding leaves the button uncovered at ${altura}px`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: altura })
    await simularListaLonga(page, { status: 200 })
    const botao = page.getByRole('button', { name: 'Ocultar Restaurante 10' })
    await botao.evaluate((elemento) => elemento.scrollIntoView({ block: 'start' }))
    await botao.focus()

    await page.keyboard.press('Enter')
    await page.getByRole('alertdialog').getByRole('button', { name: 'Ocultar' }).click()

    await expect(page.getByText('Restaurante ocultado.')).toBeVisible()
    await expect(botao).toBeFocused()
    await expect.poll(() => focoCoberto(page)).toBeNull()
  })
}

function segurar() {
  let liberar = () => {}
  const espera = new Promise<void>((resolver) => {
    liberar = resolver
  })
  return { espera, liberar: () => liberar() }
}

for (const resultado of ['success', 'server error', 'network error'] as const) {
  test(`a slow reactivation ending in ${resultado} leaves the search alone`, async ({ page }) => {
    await simularListaLonga(page, { status: 200 }, 10)
    const resposta = segurar()
    await page.route(/\/api\/admin\/restaurants\/r/, async (route) => {
      if (route.request().method() === 'OPTIONS') {
        await responder(route, 204)
        return
      }
      await resposta.espera
      if (resultado === 'network error') {
        await route.abort('internetdisconnected')
        return
      }
      await responder(route, resultado === 'success' ? 200 : 503, restauranteDeTeste(10))
    })
    const busca = page.getByRole('searchbox', { name: 'Buscar restaurante' })
    await page.getByRole('button', { name: 'Reativar Restaurante 10' }).click()
    await busca.focus()
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.keyboard.type('Resta')

    resposta.liberar()
    await expect(resultado === 'success' ? page.getByText('Restaurante reativado.') : page.getByRole('alert')).toBeVisible()
    await page.keyboard.type('urante')

    await expect(busca).toBeFocused()
    await expect(busca).toHaveValue('Restaurante')
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
  })
}

test('a next page that fails late does not pull the screen away from the search', async ({ page }) => {
  const resposta = segurar()
  await page.route(/\/api\/admin\/restaurants/, async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await responder(route, 204)
      return
    }
    if (new URL(route.request().url()).searchParams.get('page') === '1') {
      await resposta.espera
      await responder(route, 503, { status: 503 })
      return
    }
    const items = Array.from({ length: 20 }, (_, indice) => restauranteDeTeste(indice + 1))
    await responder(route, 200, { items, page: 0, size: 20, totalItems: 40, totalPages: 2 })
  })
  await abrirPerfil(page, true)
  await page.getByRole('link', { name: 'Restaurantes' }).click()
  await page.getByRole('button', { name: 'Mostrar mais' }).click()
  const busca = page.getByRole('searchbox', { name: 'Buscar restaurante' })
  await busca.focus()
  await page.evaluate(() => window.scrollTo(0, 0))

  resposta.liberar()
  await expect(page.getByRole('alert')).toBeAttached()

  await expect(busca).toBeFocused()
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
})

async function reativacaoLenta(page: Page, status: number) {
  const resposta = segurar()
  const lista = { reativado: false }
  await page.route(/\/api\/admin\/restaurants/, async (route) => {
    const metodo = route.request().method()
    if (metodo === 'OPTIONS') {
      await responder(route, 204)
      return
    }
    if (metodo === 'PATCH') {
      await resposta.espera
      lista.reativado = status === 200
      await responder(route, status, restauranteDeTeste(1))
      return
    }
    const filtro = new URL(route.request().url()).searchParams.get('status')
    const oculto = lista.reativado ? [] : [restauranteDeTeste(1, 'hidden')]
    const ativos = Array.from({ length: 12 }, (_, indice) => restauranteDeTeste(indice + 2))
    const items = filtro === 'hidden' ? oculto : filtro === 'active' ? ativos : [...oculto, ...ativos]
    await responder(route, 200, { items, page: 0, size: 20, totalItems: items.length, totalPages: 1 })
  })
  await abrirPerfil(page, true)
  await page.getByRole('link', { name: 'Restaurantes' }).click()
  return resposta
}

for (const status of [200, 503]) {
  test(`choosing a filter during a reactivation answered with ${status} keeps the focus there`, async ({ page }) => {
    const resposta = await reativacaoLenta(page, status)
    const ativos = page.getByRole('button', { name: 'Ativos' })
    await page.getByRole('button', { name: 'Reativar Restaurante 1' }).click()
    await ativos.click()
    await expect(page.getByRole('article')).toHaveCount(12)
    const rolagem = await page.evaluate(() => window.scrollY)

    resposta.liberar()
    await expect(status === 200 ? page.getByText('Restaurante reativado.') : page.getByRole('alert')).toBeAttached()

    await expect(ativos).toBeFocused()
    expect(await page.evaluate(() => window.scrollY)).toBe(rolagem)
  })
}

test('a slow reactivation under "Ocultos" still moves the focus to the title', async ({ page }) => {
  const resposta = await reativacaoLenta(page, 200)
  await page.getByRole('button', { name: 'Ocultos' }).click()
  await expect(page.getByRole('article')).toHaveCount(1)
  await page.getByRole('button', { name: 'Reativar Restaurante 1' }).focus()
  await page.keyboard.press('Enter')

  resposta.liberar()

  await expect(page.getByRole('article')).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 1, name: 'Restaurantes' })).toBeFocused()
})
