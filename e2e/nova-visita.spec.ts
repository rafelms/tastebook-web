import { expect, test, type Page } from '@playwright/test'
import { entrar, responder, simularLogin, simularMeuPerfil, supabaseUrl } from './simulacao.ts'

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

async function simular(page: Page) {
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
      await responder(route, 200, { items: pratos, page: 0, size: 20, totalItems: pratos.length, totalPages: 1 })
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
async function abrirDoInicio(page: Page) {
  await page.getByRole('main').getByRole('link', { name: /Registrar visita/ }).click()
  await expect(titulo(page, 'Nova visita')).toBeVisible()
}

async function escolher(page: Page) {
  await page.getByRole('searchbox', { name: 'Busque pelo nome ou bairro' }).fill('cant')
  await page.getByRole('button', { name: /Cantina Aurora/ }).click()
}

test('from the home to the published visit, out of the way back', async ({ page }, info) => {
  const erros: string[] = []
  page.on('pageerror', (erro) => erros.push(erro.message))
  const { envios } = await simular(page)
  await abrirDoInicio(page)
  await escolher(page)
  await page.getByRole('radio', { name: '5 estrelas' }).check()
  const celular = info.project.name === 'celular'
  const adicionar = page.getByRole('button', { name: 'Adicionar prato' })
  await nomeDoPrato(page).fill('ti')
  await expect(page.getByRole('option').first()).toBeVisible()
  await (celular ? adicionar.tap() : adicionar.click({ delay: 200 }))
  await expect(nomeDoPrato(page, 2)).toBeFocused()
  await expect(page.getByRole('option')).toHaveCount(0)
  await nomeDoPrato(page).fill('tag')
  const sugestao = page.getByRole('option', { name: /Tagliatelle ao ragu/ })
  await (celular ? sugestao.tap() : sugestao.click())
  await expect(nomeDoPrato(page)).toHaveValue('Tagliatelle ao ragu')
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
  envios.length = 0

  await page.goto('/')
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
  await registrarPelaPagina(page, 'r2')
  await publicarSemResposta(page)
  await page.reload()
  await expect(page.getByRole('alert')).toContainText(incerto)
  await expect(page.getByText('Recuperamos o que você tinha preenchido.')).toHaveCount(0)
  await avisoEntre(page)
  expect(await rascunhoGuardado(page)).toBeNull()

  await page.goto('/')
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

test('a send without answer is still told after leaving or changing the restaurant', async ({ page }) => {
  await semResposta(page)
  await registrarPelaPagina(page, 'r1')
  await publicarSemResposta(page)
  await registrarPelaPagina(page, 'r2')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.getByRole('button', { name: 'Trocar' }).click()

  await registrarPelaPagina(page, 'r1')

  await expect(page.getByRole('alert')).toContainText(incerto)
  await expect(linkDoAviso(page)).toHaveAttribute('href', '/r/r1')

  await page.evaluate(() => {
    localStorage.removeItem('tastebook:envios-sem-confirmacao')
    localStorage.removeItem('tastebook:rascunho-da-visita')
  })
  await registrarPelaPagina(page, 'r1')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await publicarSemResposta(page)
  await page.getByRole('button', { name: 'Trocar' }).click()
  await page.getByRole('searchbox', { name: 'Busque pelo nome ou bairro' }).fill('forno')
  await page.getByRole('button', { name: /Forno de Pedra/ }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)

  await registrarPelaPagina(page, 'r1')

  await expect(page.getByRole('alert')).toContainText(incerto)
  await expect(linkDoAviso(page)).toHaveAttribute('href', '/r/r1')
})
