import { expect, test, type Page } from '@playwright/test'
import { entrar, focoCoberto, responder, simularLogin, simularMeuPerfil, supabaseUrl } from './simulacao.ts'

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
const forno = { ...restaurante, id: 'r2', name: 'Forno de Pedra' }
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
      await responder(route, 200, { items: [restaurante, forno], page: 0, size: 20, totalItems: 2, totalPages: 1 })
    } else if (caminho.endsWith('/dishes')) {
      await responder(route, 200, { items: cardapio, page: 0, size: 20, totalItems: cardapio.length, totalPages: 1 })
    } else if (caminho.endsWith('/ratings')) {
      await responder(route, 200, { items: [], nextCursor: null })
    } else if (caminho.endsWith('/visits')) {
      const items = envios.length ? [{ id: 'v1', author: bia, stars: 4, comment: 'Acabou de sair.', dishes: [] }] : []
      await responder(route, 200, { items, nextCursor: null })
    } else {
      await responder(route, 200, caminho.endsWith('/r2') ? forno : restaurante)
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

async function inteiroNaTela(page: Page) {
  const aviso = page.getByRole('alert')
  await expect
    .poll(async () => {
      const [doAviso, daBarra] = await Promise.all([aviso.boundingBox(), page.locator('[data-acao-fixa]').boundingBox()])
      const limite = (page.viewportSize()?.width ?? 0) < 1024 ? (daBarra?.y ?? 0) : (page.viewportSize()?.height ?? 0)
      return (doAviso?.y ?? -1) >= 0 && (doAviso?.y ?? 0) + (doAviso?.height ?? 0) <= limite
    })
    .toBe(true)
}

for (const altura of [812, 500]) {
  test(`an uncertain result scrolls to the warning below the restaurant at ${altura}px`, async ({ page }, info) => {
    if (info.project.name === 'celular') {
      await page.setViewportSize({ width: 375, height: altura })
    }
    const { envios, rede } = await simular(page)
    await abrirDoInicio(page)
    await escolher(page)
    rede.resposta = 503
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight))

    await publicar(page).click()

    await expect(page.getByRole('alert')).toContainText('Confira na página do restaurante')
    await inteiroNaTela(page)
    const doAviso = (await page.getByRole('alert').boundingBox())!
    const daTroca = (await page.getByRole('button', { name: 'Trocar' }).boundingBox())!
    expect(doAviso.y).toBeGreaterThan(daTroca.y)
    expect(envios).toHaveLength(1)
  })
}

test('the focus stays on the link of the warning when the second answer is uncertain', async ({ page }) => {
  const { rede } = await simular(page)
  rede.resposta = 503
  let liberar: () => void = () => {}
  let segurar = false
  await page.route(/\/api\/visits$/, async (route) => {
    if (route.request().method() === 'POST' && segurar) {
      await new Promise<void>((resolver) => (liberar = resolver))
    }
    await route.fallback()
  })
  await abrirDoInicio(page)
  await escolher(page)
  await publicar(page).click()
  const link = page.getByRole('alert').getByRole('link', { name: 'Abrir a página do restaurante em outra aba' })
  await expect(link).toBeVisible()
  segurar = true

  await publicar(page).click()
  await expect(page.getByRole('button', { name: 'Publicando…' })).toBeVisible()
  await link.focus()
  const mensagem = await page.getByRole('alert').locator('p').elementHandle()
  liberar()

  await expect(publicar(page)).toBeVisible()
  await expect(link).toBeFocused()
  expect(await mensagem!.evaluate((no) => no.isConnected)).toBe(false)
  await expect(page.getByRole('alert')).toContainText('Confira na página do restaurante')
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

const comentario = (page: Page) => page.getByRole('textbox', { name: 'Como foi a experiência?' })
const saidasDaTela = (page: Page, celular: boolean) => ({
  voltar: page.getByRole('button', { name: 'Voltar' }),
  link: page.getByRole('link', { name: celular ? 'Tastebook, início' : 'Ranking' }),
})

for (const controle of ['voltar', 'link'] as const) {
  for (const [abrir, fechar] of [
    ['clique', 'botão'],
    ['clique', 'Escape'],
    ['teclado', 'botão'],
    ['teclado', 'Escape'],
    ['toque', 'botão'],
  ] as const) {
    test(`the focus returns to "${controle}" opened by ${abrir} and closed by ${fechar}`, async ({ page }, info) => {
      const celular = info.project.name === 'celular'
      test.skip(abrir === 'toque' && !celular, 'só o projeto de celular tem toque')
      await simular(page)
      await abrirDoInicio(page)
      await comentario(page).fill('Rascunho')
      const alvo = saidasDaTela(page, celular)[controle]

      if (abrir === 'teclado') {
        await alvo.focus()
        await page.keyboard.press('Enter')
      } else if (abrir === 'toque') {
        await alvo.tap()
      } else {
        await alvo.click()
      }
      await expect(dialogo(page)).toBeVisible()
      if (fechar === 'Escape') {
        await page.keyboard.press('Escape')
      } else {
        await dialogo(page).getByRole('button', { name: 'Continuar editando' }).click()
      }

      await expect(dialogo(page)).toBeHidden()
      await expect(alvo).toBeFocused()
    })
  }
}

for (const fechar of ['botão', 'Escape']) {
  test(`the focus returns to the field after the browser back, closed by ${fechar}`, async ({ page }) => {
    await simular(page)
    await abrirDoInicio(page)
    await comentario(page).fill('Rascunho')

    await page.goBack()
    await expect(dialogo(page)).toBeVisible()
    if (fechar === 'Escape') {
      await page.keyboard.press('Escape')
    } else {
      await dialogo(page).getByRole('button', { name: 'Continuar editando' }).click()
    }

    await expect(comentario(page)).toBeFocused()
  })
}

test('a failure with the question open takes the focus to the warning', async ({ page }, info) => {
  if (info.project.name === 'celular') {
    await page.setViewportSize({ width: 375, height: 500 })
  }
  await simular(page)
  await abrirDoInicio(page)
  await escolher(page)
  let liberar: () => void = () => {}
  const espera = new Promise<void>((resolver) => (liberar = resolver))
  await page.route(/\/api\/visits$/, async (route) => {
    if (route.request().method() === 'POST') {
      await espera
    }
    await responder(route, 503, {})
  })
  await comentario(page).fill('Rascunho')
  await publicar(page).click()
  await page.getByRole('button', { name: 'Voltar' }).click()
  await expect(page.getByRole('alertdialog', { name: 'Sair agora?' })).toBeVisible()

  liberar()
  await expect(dialogo(page)).toBeVisible()
  await page.keyboard.press('Escape')

  const aviso = page.getByRole('alert')
  await expect(aviso).toBeFocused()
  await expect
    .poll(async () => {
      const [doAviso, daBarra] = await Promise.all([aviso.boundingBox(), page.locator('[data-acao-fixa]').boundingBox()])
      const limite = (page.viewportSize()?.width ?? 0) < 1024 ? (daBarra?.y ?? 0) : (page.viewportSize()?.height ?? 0)
      return (doAviso?.y ?? -1) >= 0 && (doAviso?.y ?? 0) + (doAviso?.height ?? 0) <= limite
    })
    .toBe(true)
})

test('the logo link has 44px without moving the content', async ({ page }, info) => {
  test.skip(info.project.name !== 'celular', 'o cabeçalho é só do celular')
  await simular(page)
  await abrirDoInicio(page)

  const link = await page.getByRole('link', { name: 'Tastebook, início' }).boundingBox()
  const cabecalho = await page.locator('header').first().boundingBox()

  expect(link?.height).toBe(44)
  expect(cabecalho?.height).toBe(56)
})

for (const tema of ['claro', 'escuro']) {
  test(`the outline of the active suggestion is whole in the ${tema} theme`, async ({ page }) => {
    await page.addInitScript((valor) => window.localStorage.setItem('tastebook:tema', valor), tema)
    await page.setViewportSize({ width: 375, height: 812 })
    await simular(page)
    await abrirDoInicio(page)
    await escolher(page)
    await nomeDoPrato(page).fill('ti')
    await expect(page.getByRole('option')).toHaveCount(3)

    for (let passo = 0; passo < 3; passo++) {
      await page.keyboard.press('ArrowDown')
      const contorno = await page.getByRole('option', { selected: true }).evaluate((opcao) => {
        const estilo = getComputedStyle(opcao)
        return [estilo.outlineStyle, estilo.outlineWidth, estilo.outlineOffset]
      })
      expect(contorno).toEqual(['solid', '3px', '-3px'])
    }
  })
}

test('a suggestion can be tapped', async ({ page }, info) => {
  test.skip(info.project.name !== 'celular', 'só o projeto de celular tem toque')
  await simular(page)
  await abrirDoInicio(page)
  await escolher(page)
  await nomeDoPrato(page).fill('tag')

  await page.getByRole('option', { name: /Tagliatelle/ }).tap()

  await expect(nomeDoPrato(page)).toHaveValue('Tagliatelle ao ragu')
  await nomeDoPrato(page).fill('tir')
  await expect(page.getByRole('option').first()).toBeVisible()
  await page.getByRole('button', { name: 'Adicionar prato' }).tap()
  await expect(nomeDoPrato(page, 2)).toBeFocused()
})

test('a slow press on "Adicionar prato" still counts with the suggestions open', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 1400 })
  await simular(page)
  await abrirDoInicio(page)
  await escolher(page)
  await nomeDoPrato(page).fill('ti')
  await expect(page.getByRole('option').first()).toBeVisible()
  const caixa = (await page.getByRole('button', { name: 'Adicionar prato' }).boundingBox())!

  await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(200)
  await page.mouse.up()

  await expect(nomeDoPrato(page, 2)).toBeFocused()
  await expect(page.getByRole('option')).toHaveCount(0)
})

for (const fechar of ['botão', 'Escape']) {
  test(`a second browser back with the question open keeps the focus place, closed by ${fechar}`, async ({ page }) => {
    await simular(page)
    await abrirDoInicio(page)
    await comentario(page).fill('Rascunho')

    await page.goBack()
    await expect(dialogo(page)).toBeVisible()
    await page.goBack()
    await expect(dialogo(page)).toBeVisible()
    if (fechar === 'Escape') {
      await page.keyboard.press('Escape')
    } else {
      await dialogo(page).getByRole('button', { name: 'Continuar editando' }).click()
    }

    await expect(comentario(page)).toBeFocused()
  })
}

test('the suggestions close after a link of the page is dragged', async ({ page }, info) => {
  test.skip(info.project.name !== 'computador', 'arrastar um link é do computador')
  await simular(page)
  await abrirDoInicio(page)
  await escolher(page)
  await nomeDoPrato(page).fill('ti')
  await expect(page.getByRole('option').first()).toBeVisible()
  const caixa = (await page.getByRole('link', { name: 'Ranking' }).boundingBox())!

  await page.mouse.move(caixa.x + 20, caixa.y + caixa.height / 2)
  await page.mouse.down()
  await page.mouse.move(caixa.x + 400, caixa.y + 200, { steps: 8 })
  await page.mouse.up()

  await expect(nomeDoPrato(page)).not.toBeFocused()
  await expect(page.getByRole('option')).toHaveCount(0)
})


const chaveDoRascunho = 'tastebook:rascunho-da-visita'
const recuperamos = (page: Page) => page.getByText('Recuperamos o que você tinha preenchido.').filter({ visible: true }).first()
const rascunhoGuardado = (page: Page) => page.evaluate((chave) => localStorage.getItem(chave), chaveDoRascunho)

async function vencerASessao(page: Page) {
  await page.route(`${supabaseUrl}/auth/v1/token**`, (route) =>
    route.request().url().includes('grant_type=refresh_token')
      ? responder(route, 400, { error: 'invalid_grant', error_description: 'Invalid Refresh Token' })
      : route.fallback(),
  )
  await page.evaluate(() => {
    const chave = Object.keys(localStorage).find((item) => item.endsWith('-auth-token'))!
    localStorage.setItem(chave, JSON.stringify({ ...JSON.parse(localStorage.getItem(chave)!), expires_at: 1 }))
  })
}

test('the login expires in the middle of a visit, and it is published after signing in again', async ({ page }) => {
  const { envios } = await simular(page)
  await abrirDoInicio(page)
  await escolher(page)
  await page.getByRole('radio', { name: '5 estrelas' }).check()
  await page.getByRole('textbox', { name: 'Como foi a experiência?' }).fill('Ficou pela metade.')
  await vencerASessao(page)

  await nomeDoPrato(page).fill('tag')

  await expect(page.getByLabel('E-mail')).toBeVisible()
  expect(await rascunhoGuardado(page)).toContain('Ficou pela metade.')
  await entrar(page)
  await expect(titulo(page, 'Nova visita')).toBeVisible()
  await expect(recuperamos(page)).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Como foi a experiência?' })).toHaveValue('Ficou pela metade.')
  await expect(page.getByRole('radio', { name: '5 estrelas' })).toBeChecked()
  await expect(nomeDoPrato(page)).toHaveValue('tag')

  await publicar(page).click()

  await expect(page.getByText('Visita publicada!')).toBeVisible()
  expect(envios).toEqual([{ restaurantId: 'r1', stars: 5, comment: 'Ficou pela metade.', dishes: [{ name: 'tag' }] }])
  expect(await rascunhoGuardado(page)).toBeNull()
})

const incerto = 'Não deu para confirmar se a visita foi publicada.'
const linkDoAviso = (page: Page) => page.getByRole('alert').getByRole('link', { name: 'Abrir a página do restaurante em outra aba' })

async function semResposta(page: Page) {
  await simular(page)
  await page.route(/\/api\/visits$/, (route) =>
    route.request().method() === 'POST' ? new Promise(() => {}) : route.fallback(),
  )
}

async function registrarPelaPagina(page: Page, id: string) {
  await page.goto(`/r/${id}`)
  await page.getByRole('main').getByRole('link', { name: 'Registrar visita' }).filter({ visible: true }).first().click()
  await expect(titulo(page, 'Nova visita')).toBeVisible()
}

async function publicarSemResposta(page: Page) {
  await publicar(page).click()
  await expect(page.getByRole('button', { name: 'Publicando…' })).toBeVisible()
}

async function avisoEntre(page: Page) {
  const caixa = async (nome: string) => (await page.getByRole('heading', { level: 2, name: nome }).boundingBox())!.y
  const doAviso = (await page.getByRole('alert').boundingBox())!.y
  const daTroca = (await page.getByRole('button', { name: 'Trocar' }).boundingBox())!.y
  expect(doAviso).toBeGreaterThan(daTroca)
  expect(doAviso).toBeLessThan(await caixa('O que você provou?'))
}

test('a reload while publishing brings the visit back with the warning below the restaurant', async ({ page }) => {
  await semResposta(page)
  await abrirDoInicio(page)
  await escolher(page)
  await page.getByRole('textbox', { name: 'Como foi a experiência?' }).fill('Enviando.')
  await publicarSemResposta(page)

  await page.reload()

  await expect(recuperamos(page)).toBeVisible()
  await expect(page.getByRole('alert')).toContainText(incerto)
  await expect(linkDoAviso(page)).toHaveAttribute('href', '/r/r1')
  await avisoEntre(page)

  await page.getByRole('button', { name: 'Começar de novo' }).click()

  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.getByRole('textbox', { name: 'Como foi a experiência?' })).toHaveValue('')
  expect(await rascunhoGuardado(page)).toBeNull()
  await escolher(page)
  await expect(page.getByRole('alert')).toContainText(incerto)
})

test('publishing without changing anything keeps only the warning after a reload', async ({ page }) => {
  await semResposta(page)
  await registrarPelaPagina(page, 'r1')
  await publicarSemResposta(page)

  await page.reload()

  await expect(page.getByRole('alert')).toContainText(incerto)
  await expect(page.getByText('Recuperamos o que você tinha preenchido.')).toHaveCount(0)
  await avisoEntre(page)
  expect(await rascunhoGuardado(page)).toBeNull()
})

for (const [nome, naOutraPagina] of [
  ['typing', (page: Page) => page.getByRole('textbox', { name: 'Como foi a experiência?' }).pressSequentially('a')],
  ['tapping "Trocar"', (page: Page) => page.getByRole('button', { name: 'Trocar' }).click()],
] as const) {
  test(`a send without answer is still told after ${nome} on the page of another restaurant`, async ({ page }) => {
    await semResposta(page)
    await registrarPelaPagina(page, 'r1')
    await publicarSemResposta(page)
    await registrarPelaPagina(page, 'r2')
    await expect(page.getByRole('alert')).toHaveCount(0)
    await naOutraPagina(page)

    await registrarPelaPagina(page, 'r1')

    await expect(page.getByRole('alert')).toContainText(incerto)
    await expect(linkDoAviso(page)).toHaveAttribute('href', '/r/r1')
  })
}

test('a send without answer is still told after changing the restaurant while it was being sent', async ({ page }) => {
  await semResposta(page)
  await registrarPelaPagina(page, 'r1')
  await publicarSemResposta(page)
  await page.getByRole('button', { name: 'Trocar' }).click()
  await page.getByRole('searchbox', { name: 'Busque pelo nome ou bairro' }).fill('forno')
  await page.getByRole('button', { name: /Forno de Pedra/ }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)

  await registrarPelaPagina(page, 'r1')

  await expect(page.getByRole('alert')).toContainText(incerto)
  await expect(linkDoAviso(page)).toHaveAttribute('href', '/r/r1')
})
