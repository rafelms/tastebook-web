import { expect, test, type Page } from '@playwright/test'
import { entrar, focoCoberto, responder, simularLogin, simularMeuPerfil } from './simulacao.ts'

const palmas = { id: 1721000, name: 'Palmas', state: 'TO' }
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
const bia = { username: 'bia', displayName: 'Bia Lopes', avatarColor: 1 }
const pratos = [
  { id: 'p1', name: 'Tagliatelle ao ragu', rating: 91, ratingCount: 12, addedBy: bia },
  { id: 'p2', name: 'Tiramisù', rating: 74, ratingCount: 3, addedBy: bia },
]

async function simular(page: Page, { cardapio = pratos } = {}) {
  const envios: unknown[] = []
  const rede = { fora: false, resposta: 201 }
  await simularLogin(page)
  await simularMeuPerfil(page)
  await page.route(/\/api\/(restaurants|dishes|visits)/, async (route) => {
    if (rede.fora) {
      await route.abort('internetdisconnected')
      return
    }
    const caminho = new URL(route.request().url()).pathname
    if (caminho === '/api/visits') {
      if (route.request().method() === 'POST') {
        envios.push(route.request().postDataJSON())
      }
      await responder(route, rede.resposta, { id: 'v1' })
    } else if (caminho === '/api/restaurants') {
      await responder(route, 200, { items: [restaurante], page: 0, size: 20, totalItems: 1, totalPages: 1 })
    } else if (caminho.endsWith('/dishes')) {
      await responder(route, 200, { items: cardapio, page: 0, size: 20, totalItems: cardapio.length, totalPages: 1 })
    } else if (caminho.endsWith('/ratings')) {
      await responder(route, 200, { items: [], nextCursor: null })
    } else if (caminho.endsWith('/visits')) {
      const items = envios.length ? [{ id: 'v1', author: bia, stars: 4, comment: 'Acabou de sair.', dishes: [] }] : []
      await responder(route, 200, { items, nextCursor: null })
    } else {
      await responder(route, 200, restaurante)
    }
  })
  await page.goto('/')
  await entrar(page)
  await expect(page.getByRole('heading', { level: 1, name: /provar hoje/ })).toBeVisible()
  return { envios, rede }
}

const titulo = (page: Page, nome: string) => page.getByRole('heading', { level: 1, name: nome })
const publicar = (page: Page) => page.getByRole('button', { name: 'Publicar visita' })
const nomeDoPrato = (page: Page, numero = 1) => page.getByRole('combobox', { name: `Nome do prato ${numero}` })
const dialogo = (page: Page) => page.getByRole('alertdialog', { name: 'Sair sem publicar?' })

async function abrirDoInicio(page: Page) {
  await page.getByRole('main').getByRole('link', { name: /Registrar visita/ }).click()
  await expect(titulo(page, 'Nova visita')).toBeVisible()
}

async function escolher(page: Page) {
  await page.getByRole('searchbox', { name: 'Busque pelo nome ou bairro' }).fill('cant')
  await page.getByRole('button', { name: /Cantina Aurora/ }).click()
}

test('from the home to the published visit, out of the way back', async ({ page }) => {
  const erros: string[] = []
  page.on('pageerror', (erro) => erros.push(erro.message))
  const { envios } = await simular(page)
  await abrirDoInicio(page)
  await escolher(page)
  await page.getByRole('radio', { name: '5 estrelas' }).check()
  await nomeDoPrato(page).fill('tag')
  await page.getByRole('option', { name: /Tagliatelle ao ragu/ }).click()
  await page.getByRole('textbox', { name: 'Nota do prato 1' }).fill('9,5')
  await page.getByRole('textbox', { name: 'Como foi a experiência?' }).fill('Muito bom.')

  await publicar(page).click()

  await expect(titulo(page, 'Cantina Aurora')).toBeVisible()
  await expect(page.getByRole('status', { name: 'Aviso' })).toHaveText('Visita publicada!')
  await expect(page.getByText('Acabou de sair.')).toBeVisible()
  expect(envios).toEqual([{ restaurantId: 'r1', stars: 5, comment: 'Muito bom.', dishes: [{ name: 'Tagliatelle ao ragu', score: 95 }] }])
  await page.reload()
  await expect(titulo(page, 'Cantina Aurora')).toBeVisible()
  await expect(page.getByText('Acabou de sair.')).toBeVisible()
  await expect(page.getByRole('status', { name: 'Aviso' })).toBeEmpty()
  await page.goBack()
  await expect(titulo(page, 'Nova visita')).toBeHidden()
  await expect(page.getByRole('heading', { level: 1, name: /provar hoje/ })).toBeVisible()
  expect(erros).toEqual([])
})

test('publishing from the restaurant page leaves "Voltar" pointing before it', async ({ page }) => {
  await simular(page)
  await page.getByRole('link', { name: 'Buscar restaurante' }).click()
  await page.getByRole('searchbox').fill('cant')
  await page.getByRole('link', { name: 'Cantina Aurora' }).click()
  await page.getByRole('link', { name: 'Avaliar este prato' }).click()
  await expect(nomeDoPrato(page)).toHaveValue('Tagliatelle ao ragu')
  await expect(page.getByText('Italiana · Pinheiros')).toBeVisible()

  await publicar(page).click()
  await expect(titulo(page, 'Cantina Aurora')).toBeVisible()
  await expect(page.getByText('Acabou de sair.')).toBeVisible()
  await page.getByRole('button', { name: 'Voltar' }).click()

  await expect(titulo(page, 'Buscar')).toBeVisible()
  await expect(page.getByRole('searchbox')).toHaveValue('cant')
})

test('there is no bottom bar, and the button is fixed only on the phone', async ({ page }, info) => {
  await simular(page)
  await abrirDoInicio(page)
  const celular = info.project.name === 'celular'

  await expect(page.getByRole('navigation', { name: 'Principal' })).toHaveCount(celular ? 0 : 1)
  const posicao = await page.locator('[data-acao-fixa]').evaluate((barra) => getComputedStyle(barra).position)
  expect(posicao).toBe(celular ? 'fixed' : 'static')
})

test('the click on "Adicionar prato" is not lost with the suggestions open', async ({ page }) => {
  await simular(page)
  await abrirDoInicio(page)
  await escolher(page)
  await nomeDoPrato(page).fill('ti')
  await expect(page.getByRole('option').first()).toBeVisible()

  await page.getByRole('button', { name: 'Adicionar prato' }).click()

  await expect(nomeDoPrato(page, 2)).toBeFocused()
  await expect(page.getByRole('option')).toHaveCount(0)
})

test('leaving with something typed asks first, on links and on back', async ({ page }) => {
  await simular(page)
  await abrirDoInicio(page)
  await page.getByRole('textbox', { name: 'Como foi a experiência?' }).fill('Rascunho')

  await page.goBack()
  await expect(dialogo(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialogo(page)).toBeHidden()
  await expect(titulo(page, 'Nova visita')).toBeVisible()

  await page.getByRole('link', { name: 'Tastebook, início' }).or(page.getByRole('link', { name: 'Ranking' })).first().click()
  await expect(dialogo(page)).toBeVisible()
  await dialogo(page).getByRole('button', { name: 'Sair' }).click()
  await expect(titulo(page, 'Nova visita')).toBeHidden()
})

test('the skip link does not ask to leave', async ({ page }) => {
  await simular(page)
  await abrirDoInicio(page)
  await page.getByRole('textbox', { name: 'Como foi a experiência?' }).fill('Rascunho')
  await page.getByRole('link', { name: 'Pular para o conteúdo' }).focus()

  await page.keyboard.press('Enter')

  await expect(page.locator('main')).toBeFocused()
  await expect(dialogo(page)).toBeHidden()
})

test('without connection nothing is lost and it can be sent later', async ({ page }) => {
  const { envios, rede } = await simular(page)
  await abrirDoInicio(page)
  await escolher(page)
  await page.getByRole('textbox', { name: 'Como foi a experiência?' }).fill('Guardado')
  rede.fora = true
  await page.context().setOffline(true)

  await publicar(page).click()
  await expect(page.getByRole('alert')).toContainText('Confira sua conexão')
  await expect(page.getByRole('alert')).toBeInViewport({ ratio: 1 })

  rede.fora = false
  await page.context().setOffline(false)
  expect(envios).toEqual([])
  await publicar(page).click()
  await expect(titulo(page, 'Cantina Aurora')).toBeVisible()
  expect(envios).toHaveLength(1)
})

test('an uncertain result is shown above the fixed button', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 500 })
  const { envios, rede } = await simular(page)
  await abrirDoInicio(page)
  await escolher(page)
  rede.resposta = 503

  await publicar(page).click()

  const aviso = page.getByRole('alert')
  await expect(aviso).toContainText('Confira na página do restaurante')
  const [doAviso, daBarra] = await Promise.all([aviso.boundingBox(), page.locator('[data-acao-fixa]').boundingBox()])
  expect((doAviso?.y ?? 0) + (doAviso?.height ?? 0)).toBeLessThanOrEqual(daBarra?.y ?? 0)
  expect(envios).toHaveLength(1)
})

for (const altura of [812, 500]) {
  test(`keyboard focus is never under the fixed button at ${altura}px`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: altura })
    await simular(page)
    await abrirDoInicio(page)
    await escolher(page)
    for (let total = 0; total < 3; total++) {
      await page.getByRole('button', { name: 'Adicionar prato' }).click()
    }
    await page.getByRole('button', { name: 'Voltar' }).focus()

    const cobertos: string[] = []
    for (const tecla of ['Tab', 'Shift+Tab']) {
      for (let passo = 0; passo < 24; passo++) {
        await page.keyboard.press(tecla)
        const coberto = await focoCoberto(page)
        if (coberto) {
          cobertos.push(coberto)
        }
      }
    }
    expect(cobertos).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}

test('a long dish name without spaces does not widen the page', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 })
  await simular(page)
  await abrirDoInicio(page)
  await escolher(page)

  await nomeDoPrato(page).fill('x'.repeat(80))

  await expect(page.getByRole('option', { name: /Cadastrar/ })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
})

test('from "Registrar visita" on a direct link to the restaurant, "Voltar" leaves the page', async ({ page }) => {
  const { envios } = await simular(page)
  await page.goto('/r/r1')
  await expect(page.getByText('Seja o primeiro a ir.')).toBeVisible()
  await page.getByRole('link', { name: 'Registrar visita' }).click()
  await expect(page.getByText('Italiana · Pinheiros')).toBeVisible()
  await page.getByRole('textbox', { name: 'Como foi a experiência?' }).fill('Ótimo.')

  await publicar(page).click()
  await expect(page.getByText('Acabou de sair.')).toBeVisible()
  await page.getByRole('button', { name: 'Voltar' }).click()

  await expect(titulo(page, 'Buscar')).toBeVisible()
  expect(envios).toEqual([{ restaurantId: 'r1', stars: 4, comment: 'Ótimo.', dishes: [] }])
})

for (const altura of [812, 500]) {
  for (const quantos of [1, 19]) {
    test(`all the suggestions can be seen above the fixed button: ${quantos} dishes at ${altura}px`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: altura })
      const cardapio = Array.from({ length: quantos }, (_, indice) => ({ ...pratos[0]!, id: `p${indice}`, name: `Prato ${indice + 1}` }))
      await simular(page, { cardapio })
      await abrirDoInicio(page)
      await escolher(page)
      const nome = nomeDoPrato(page)
      await nome.evaluate((campo) => campo.scrollIntoView({ block: 'end' }))

      await nome.fill('pra')

      const acima = async (nomeDaOpcao: RegExp) => {
        const opcao = page.getByRole('option', { name: nomeDaOpcao })
        await expect
          .poll(async () => {
            const [caixa, barra] = await Promise.all([opcao.boundingBox(), page.locator('[data-acao-fixa]').boundingBox()])
            const limite = barra && (await page.locator('[data-acao-fixa]').evaluate((b) => getComputedStyle(b).position)) === 'fixed' ? barra.y : altura
            return Boolean(caixa) && caixa!.y >= 0 && caixa!.y + caixa!.height <= limite
          })
          .toBe(true)
      }
      await acima(/Cadastrar/)
      for (let passo = 0; passo < quantos; passo++) {
        await page.keyboard.press('ArrowDown')
      }
      await acima(new RegExp(`^Prato ${quantos} `))
      await acima(/Cadastrar/)
    })
  }
}
