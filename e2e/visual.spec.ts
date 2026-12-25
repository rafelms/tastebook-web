import { expect, test, type Locator, type Page } from '@playwright/test'
import { apiUrl, focoCoberto, perfilDaAna, responder, sessaoFalsa, simularMeuPerfil, visitaDoFeed } from './simulacao.ts'

const restaurante = { id: 'r1', name: 'Cantina Aurora', address: 'Rua A, 1', neighborhood: 'Centro', rating: 87, ratingCount: 3 }
const cores = ['Brasa', 'Mostarda', 'Sálvia', 'Baunilha', 'Terracota', 'Carvão', 'Areia', 'Oliva']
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

for (const tema of temas) {
  test(`the floating surfaces are glass in the ${tema} theme`, async ({ page }, info) => {
    await preparar(page, { tema })
    await page.goto('/r/r1')

    for (const superficie of superficiesDeVidro(page, info.project.name === 'celular')) {
      const { fundo, desfoque } = await estilo(superficie)
      expect(opaca(fundo)).toBe(false)
      expect(desfoque).toContain('blur(16px)')
    }
    await expect(page.locator('.vidro .vidro, .vidro .max-lg\\:vidro')).toHaveCount(0)
  })

  test(`with more contrast the glass is opaque and has an edge in the ${tema} theme`, async ({ page }, info) => {
    await page.emulateMedia({ contrast: 'more' })
    await preparar(page, { tema })
    await page.goto('/r/r1')

    for (const superficie of superficiesDeVidro(page, info.project.name === 'celular')) {
      const { cor, fundo, borda, desfoque } = await estilo(superficie)
      expect(opaca(fundo)).toBe(true)
      expect(borda).toBe(cor)
      expect(desfoque).toBe('none')
      expect(contraste(cor, fundo)).toBeGreaterThanOrEqual(4.5)
    }
  })

  test(`with less transparency the glass is opaque in the ${tema} theme`, async ({ page }, info) => {
    const sessao = await page.context().newCDPSession(page)
    await sessao.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] })
    await preparar(page, { tema })
    await page.goto('/r/r1')

    for (const superficie of superficiesDeVidro(page, info.project.name === 'celular')) {
      const { fundo, desfoque } = await estilo(superficie)
      expect(opaca(fundo)).toBe(true)
      expect(desfoque).toBe('none')
    }
  })

  test(`the coloured top of the home has readable text in the ${tema} theme`, async ({ page }) => {
    await preparar(page, { tema })
    await page.goto('/')
    const topo = page.locator('main [data-slot="topo"]')

    const { cor, fundo } = await estilo(topo)
    const forma = await estilo(topo.locator('[data-slot="forma-do-topo"] svg'))

    expect(contraste(cor, fundo)).toBeGreaterThanOrEqual(4.5)
    expect(contraste(cor, forma.cor)).toBeGreaterThanOrEqual(4.5)
  })

  for (const [indice, nome] of cores.entries()) {
    test(`the top of my profile is readable with the avatar colour ${nome} in the ${tema} theme`, async ({ page }, info) => {
      await preparar(page, { tema, perfil: { ...perfilDaAna, avatarColor: indice } })
      await page.goto('/perfil')
      const topo = page.locator('main [data-slot="topo"]')
      await expect(page.getByRole('heading', { level: 1, name: 'Ana Silva' })).toBeVisible()
      await expect(topo).toHaveAttribute('data-tom', String(indice))

      const { cor, fundo } = await estilo(topo)
      const forma = await estilo(topo.locator('[data-slot="forma-do-topo"] svg'))
      const editar = await estilo(page.getByRole('button', { name: 'Editar perfil' }))

      expect(contraste(cor, fundo)).toBeGreaterThanOrEqual(4.5)
      expect(contraste(cor, forma.cor)).toBeGreaterThanOrEqual(4.5)
      expect(contraste(editar.cor, editar.fundo)).toBeGreaterThanOrEqual(4.5)
      if (info.project.name === 'celular') {
        expect((await estilo(page.getByRole('link', { name: 'Tastebook, início' }))).cor).toBe(cor)
      }
    })
  }
}

test('a browser without backdrop-filter gets opaque surfaces', async ({ page }, info) => {
  await page.route('**/assets/*.css', async (route) => {
    const resposta = await route.fetch()
    const folha = await resposta.text()
    expect(folha).toContain('backdrop-filter:blur(1px)')
    await route.fulfill({ response: resposta, body: folha.replaceAll('backdrop-filter:blur(1px)', 'sem-desfoque:1px') })
  })
  await preparar(page)
  await page.goto('/r/r1')

  for (const superficie of superficiesDeVidro(page, info.project.name === 'celular')) {
    const { fundo, desfoque } = await estilo(superficie)
    expect(opaca(fundo)).toBe(true)
    expect(desfoque).toBe('none')
  }
})

test('on the phone "Voltar" is a round button that stays while the page scrolls', async ({ page }, info) => {
  test.skip(info.project.name !== 'celular', 'no computador o Voltar fica no fluxo, com texto')
  await preparar(page)
  await page.setViewportSize({ width: 375, height: 500 })
  await page.goto('/nova-visita')
  const voltar = page.getByRole('button', { name: 'Voltar' })
  const antes = (await voltar.boundingBox())!
  expect([antes.width, antes.height]).toEqual([48, 48])

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))

  expect(await voltar.boundingBox()).toEqual(antes)
})

test('on the computer "Voltar" shows its text', async ({ page }, info) => {
  test.skip(info.project.name !== 'computador', 'só o computador mostra o texto')
  await preparar(page)
  await page.goto('/nova-visita')

  const texto = page.getByRole('button', { name: 'Voltar' }).getByText('Voltar')

  expect((await texto.boundingBox())!.width).toBeGreaterThan(20)
})

for (const texto of ['100%', '200%']) {
  test(`at 320px with text at ${texto} the bar fits, its tabs keep 44px and "Nova visita" stays apart`, async ({ page }, info) => {
    test.skip(info.project.name !== 'celular', 'a barra é só do celular')
    await preparar(page)
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto('/')
    await page.addStyleTag({ content: `html { font-size: ${texto} }` })
    const barra = page.getByRole('navigation', { name: 'Principal' })

    const capsula = (await barra.getByRole('list').boundingBox())!
    const nova = (await barra.getByRole('link', { name: 'Nova visita' }).boundingBox())!

    expect([nova.width, nova.height]).toEqual([64, 64])
    expect(nova.x - (capsula.x + capsula.width)).toBeGreaterThanOrEqual(8)
    expect(nova.x + nova.width).toBeLessThanOrEqual(320)
    for (const aba of await barra.getByRole('list').getByRole('link').all()) {
      const caixa = (await aba.boundingBox())!
      expect(caixa.width).toBeGreaterThanOrEqual(44)
      expect(caixa.height).toBeGreaterThanOrEqual(44)
      expect(await aba.locator('span').evaluate((rotulo) => rotulo.scrollWidth <= rotulo.parentElement!.clientWidth)).toBe(true)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  })
}

test('the sign-in sheet drawn before the app loads is the same glass as the real one', async ({ page }) => {
  const folha = page.locator('.vidro-denso').filter({ visible: true })
  await page.route('**/assets/*.js', (route) => route.abort())
  await page.goto('/entrar', { waitUntil: 'commit' })
  await expect(folha).toHaveCount(1)
  const antes = await estilo(folha)

  await page.unroute('**/assets/*.js')
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  expect(await estilo(folha)).toEqual(antes)
})

test('the keyboard focus is never left under the floating "Voltar"', async ({ page }, info) => {
  test.skip(info.project.name !== 'celular', 'o Voltar só flutua no celular')
  await preparar(page)
  await page.setViewportSize({ width: 375, height: 500 })
  await page.goto('/nova-visita')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.getByRole('textbox', { name: 'Como foi a experiência?' }).focus()

  for (let passo = 0; passo < 8; passo++) {
    await page.keyboard.press('Shift+Tab')
    expect(await focoCoberto(page)).toBeNull()
  }
})

for (const tema of temas) {
  for (const [indice, nome] of cores.entries()) {
    test(`the top of another profile is readable with the avatar colour ${nome} in the ${tema} theme`, async ({ page }) => {
      await preparar(page, { tema })
      await page.route(`${apiUrl}/api/profiles/bia`, (route) =>
        responder(route, 200, { username: 'bia', displayName: 'Bia Lopes', avatarColor: indice }),
      )
      await page.goto('/u/bia')
      const topo = page.locator('main [data-slot="topo"]')
      await expect(page.getByRole('heading', { level: 1, name: 'Bia Lopes' })).toBeVisible()
      await expect(topo).toHaveAttribute('data-tom', String(indice))

      const { cor, fundo } = await estilo(topo)
      const forma = await estilo(topo.locator('[data-slot="forma-do-topo"] svg'))

      expect(contraste(cor, fundo)).toBeGreaterThanOrEqual(4.5)
      expect(contraste(cor, forma.cor)).toBeGreaterThanOrEqual(4.5)
    })
  }
}

test('the city list inside the sign-up sheet is opaque, never glass over glass', async ({ page }) => {
  await preparar(page, { perfil: null })
  await page.route(`${apiUrl}/api/cities**`, (route) => responder(route, 200, { items: [{ id: 1, name: 'Palmas', state: 'TO' }] }))
  await page.goto('/cadastro')
  await page.getByRole('combobox', { name: 'Cidade' }).fill('pal')
  const lista = page.getByRole('option', { name: 'Palmas, TO' })
  await expect(lista).toBeVisible()

  const { fundo, desfoque } = await estilo(page.locator('.vidro .vidro'))

  expect(opaca(fundo)).toBe(true)
  expect(desfoque).toBe('none')
})

for (const altura of [812, 500]) {
  test(`"Em breve" leaves the bar on the plain background without scrolling at ${altura}px`, async ({ page }, info) => {
    test.skip(info.project.name !== 'celular', 'a barra é só do celular')
    await preparar(page)
    await page.setViewportSize({ width: 375, height: altura })
    await page.goto('/ranking')
    const tela = page.locator('main [data-slot="topo"]')
    await expect(page.getByRole('heading', { level: 1, name: 'Ranking' })).toBeVisible()

    const caixa = (await tela.boundingBox())!

    expect([caixa.x, caixa.y, caixa.width, caixa.height]).toEqual([0, 0, 375, altura - 104])
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(altura)
  })
}

const semSobrepor = async (page: Page) => {
  const aviso = page.getByRole('status', { name: 'Aviso' }).locator('[data-aviso-fixo]')
  const caixa = (await aviso.boundingBox())!
  expect(caixa.x).toBeGreaterThanOrEqual(0)
  expect(caixa.x + caixa.width).toBeLessThanOrEqual(page.viewportSize()!.width)
  const cobertos: string[] = []
  for (const alvo of await page.locator('h1, a, button, input').filter({ visible: true }).all()) {
    const outra = await alvo.boundingBox()
    if (
      outra &&
      outra.x < caixa.x + caixa.width &&
      caixa.x < outra.x + outra.width &&
      outra.y < caixa.y + caixa.height &&
      caixa.y < outra.y + outra.height
    ) {
      cobertos.push((await alvo.getAttribute('aria-label')) ?? (await alvo.innerText()))
    }
  }
  expect(cobertos).toEqual([])
}

for (const largura of [320, 375, 1024, 1440]) {
  test(`the notice of a published visit covers no title or action at ${largura}px`, async ({ page }) => {
    await preparar(page)
    await page.setViewportSize({ width: largura, height: 800 })
    await page.goto('/r/r1')
    await expect(page.getByRole('heading', { level: 1, name: restaurante.name })).toBeVisible()
    await page.evaluate(() => history.replaceState({ usr: { publicada: true }, key: 'aviso', idx: 0 }, ''))
    await page.reload()
    await expect(page.getByText('Visita publicada!')).toBeVisible()
    await expect(page.getByRole('heading', { level: 1, name: restaurante.name })).toBeVisible()

    await semSobrepor(page)
  })

  test(`the notice of the team screen covers no title or action at ${largura}px`, async ({ page }) => {
    await preparar(page, { perfil: { ...perfilDaAna, admin: true } })
    await page.route(`${apiUrl}/api/admin/restaurants**`, (route) =>
      responder(route, 200, { items: [{ ...restaurante, status: 'hidden' }], page: 0, size: 20, totalItems: 1, totalPages: 1 }),
    )
    await page.setViewportSize({ width: largura, height: 800 })
    await page.goto('/equipe/restaurantes')
    await page.getByRole('button', { name: `Reativar ${restaurante.name}` }).click()
    await expect(page.getByText('Restaurante reativado.')).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, 0))

    await semSobrepor(page)
  })
}

const avisos = [
  {
    nome: 'of a published visit',
    abrir: async (page: Page) => {
      await preparar(page)
      await page.goto('/r/r1')
      await expect(page.getByRole('heading', { level: 1, name: restaurante.name })).toBeVisible()
      await page.evaluate(() => history.replaceState({ usr: { publicada: true }, key: 'aviso', idx: 0 }, ''))
      await page.reload()
      await expect(page.getByText('Visita publicada!')).toBeVisible()
    },
  },
  {
    nome: 'of the team screen',
    abrir: async (page: Page) => {
      await preparar(page, { perfil: { ...perfilDaAna, admin: true } })
      await page.route(`${apiUrl}/api/admin/restaurants**`, (route) =>
        responder(route, 200, { items: [{ ...restaurante, status: 'hidden' }], page: 0, size: 20, totalItems: 1, totalPages: 1 }),
      )
      await page.goto('/equipe/restaurantes')
      await page.getByRole('button', { name: `Reativar ${restaurante.name}` }).click()
      await expect(page.getByText('Restaurante reativado.')).toBeVisible()
    },
  },
]

for (const tema of temas) {
  test(`each avatar colour is the same inside the sign-up glass and in the profile form in the ${tema} theme`, async ({ page }) => {
    const coresCalculadas = async () => {
      const grupo = page.getByRole('group', { name: 'Cor do avatar' })
      const vistas: { nome: string; bolinha: string[]; previa: string[] }[] = []
      for (const nome of cores) {
        const opcao = grupo.getByRole('radio', { name: nome })
        await opcao.check({ force: true })
        const bolinha = await estilo(opcao.locator('xpath=following-sibling::span[1]'))
        const previa = await estilo(grupo.locator('[data-slot="avatar"]'))
        vistas.push({ nome, bolinha: [bolinha.fundo, bolinha.cor], previa: [previa.fundo, previa.cor] })
      }
      return vistas
    }

    await preparar(page, { tema, perfil: null })
    await page.goto('/cadastro')
    await page.getByLabel('Nome', { exact: true }).fill('Ana Silva')
    const noCadastro = await coresCalculadas()

    await preparar(page, { tema })
    await page.goto('/perfil')
    await page.getByRole('button', { name: 'Editar perfil' }).click()
    const noPerfil = await coresCalculadas()

    expect(noCadastro).toEqual(noPerfil)
  })

  test(`the sign-up notice keeps its green inside the glass in the ${tema} theme`, async ({ page }) => {
    await page.addInitScript((escolha) => localStorage.setItem('tastebook:tema', escolha), tema)
    await page.route('**/auth/v1/signup**', (route) =>
      responder(route, 200, { id: 'u1', aud: 'authenticated', email: 'ana@exemplo.com', identities: [{}] }),
    )
    await page.goto('/entrar')
    await page.getByRole('button', { name: 'Criar conta' }).click()
    await page.getByLabel('E-mail').fill('ana@exemplo.com')
    await page.getByLabel('Senha', { exact: true }).fill('segredo123')
    await page.getByRole('button', { name: 'Criar conta', exact: true }).click()

    const aviso = page.locator('[data-slot="alert"]').filter({ hasText: 'link de confirmação' })
    const { cor, borda } = await estilo(aviso)

    expect(borda).toBe(cor)
    expect(cor).not.toBe((await estilo(aviso.locator('p'))).cor)
  })
}

for (const largura of [320, 375]) {
  test(`the team notice stays at least 8px away from the logo at ${largura}px`, async ({ page }, info) => {
    test.skip(info.project.name !== 'celular', 'no computador o logo fica no menu lateral')
    await page.setViewportSize({ width: largura, height: 800 })
    await avisos[1]!.abrir(page)
    await page.evaluate(() => window.scrollTo(0, 0))

    const logo = (await page.locator('[data-slot="logo"]').filter({ visible: true }).first().boundingBox())!
    const aviso = (await page.locator('[data-aviso-fixo]').boundingBox())!

    expect(aviso.x - (logo.x + logo.width)).toBeGreaterThanOrEqual(8)
    expect(aviso.y).toBeLessThan(logo.y + logo.height)
  })
}

test('the stars under the restaurant score are clear of the comma at 320px', async ({ page }, info) => {
  test.skip(info.project.name !== 'celular', 'a medida é a do celular')
  await preparar(page)
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/r/r1')
  const nota = page.getByRole('region', { name: 'Nota do restaurante' })

  const numero = (await nota.locator('> p').boundingBox())!
  const lado = (await nota.locator('> div').boundingBox())!

  expect(lado.y - (numero.y + numero.height)).toBeGreaterThanOrEqual(24)
})

for (const largura of [320, 375]) {
  for (const { nome, abrir } of avisos) {
    test(`with text at 200% the notice ${nome} keeps a readable width at ${largura}px`, async ({ page }, info) => {
      test.skip(info.project.name !== 'celular', 'a medida é a do celular')
      await page.addInitScript(() => {
        document.addEventListener('DOMContentLoaded', () => {
          document.documentElement.style.fontSize = '200%'
        })
      })
      await page.setViewportSize({ width: largura, height: 800 })
      await abrir(page)

      const caixa = (await page.locator('[data-aviso-fixo]').boundingBox())!

      expect(caixa.width).toBeGreaterThanOrEqual(200)
      expect(caixa.x).toBeGreaterThanOrEqual(0)
      expect(caixa.x + caixa.width).toBeLessThanOrEqual(largura)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(largura)
    })
  }
}

const nomeLongo = 'Tortelli de abóbora com manteiga de sálvia, amêndoas tostadas e queijo curado da serra'

const fimDoNome = (nome: Locator) =>
  nome.evaluate((elemento) => {
    const trecho = document.createRange()
    trecho.selectNodeContents(elemento)
    const linhas = Array.from(trecho.getClientRects())
    return { linhas: linhas.length, meio: linhas.at(-1)!.top + linhas.at(-1)!.height / 2 }
  })

const meio = async (alvo: Locator) => {
  const caixa = (await alvo.boundingBox())!
  return caixa.y + caixa.height / 2
}

test('the score of a dish with a long name stays on the last line of the name', async ({ page }) => {
  await preparar(page)
  await page.route(`${apiUrl}/api/restaurants/r1/dishes**`, (route) =>
    responder(route, 200, { items: [{ id: 'p1', name: nomeLongo, rating: 85, ratingCount: 2 }], page: 0, size: 20, totalItems: 1, totalPages: 1 }),
  )
  await page.route(`${apiUrl}/api/restaurants/r1/visits**`, (route) =>
    responder(route, 200, { items: [{ ...visitaDoFeed, dishes: [{ id: 'p1', name: nomeLongo, score: 90 }] }] }),
  )
  await page.route(`${apiUrl}/api/dishes/p1/ratings**`, (route) => responder(route, 200, { items: [] }))
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto('/r/r1')

  for (const [linha, nota] of [
    [page.getByRole('button', { name: new RegExp(nomeLongo) }), '8,5'],
    [page.getByRole('list', { name: 'Pratos avaliados' }).getByRole('listitem'), '9,0'],
  ] as const) {
    const nome = linha.getByText(nomeLongo, { exact: true })
    const { linhas, meio: ultima } = await fimDoNome(nome)
    expect(linhas).toBeGreaterThan(1)
    expect(Math.abs((await meio(linha.getByText(nota))) - ultima)).toBeLessThanOrEqual(4)
    expect(Math.abs((await meio(linha.locator('[data-slot="pontilhado"]'))) - ultima)).toBeLessThanOrEqual(12)
  }
})

for (const rota of ['/', '/r/r1', '/nova-visita', '/perfil', '/buscar', '/ranking', '/u/bia', '/nada']) {
  test(`at 320px with text at 200% ${rota} does not scroll sideways`, async ({ page }, info) => {
    test.skip(info.project.name !== 'celular', 'a medida é a do celular')
    await preparar(page)
    await page.route(`${apiUrl}/api/profiles/bia`, (route) => responder(route, 200, { username: 'bia', displayName: 'Bia Lopes' }))
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto(rota)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    await page.addStyleTag({ content: 'html { font-size: 200% }' })

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  })
}
