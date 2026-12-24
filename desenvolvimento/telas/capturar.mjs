import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const { chromium } = createRequire(import.meta.url)('@playwright/test')
const [site, destino, ...so] = process.argv.slice(2)
if (!site || !destino) {
  console.log('Uso: node desenvolvimento/telas/capturar.mjs <site> <pasta de destino> [tela ...]')
  process.exit(1)
}
const api = 'http://127.0.0.1:8080'
const agora = Date.now()
const ha = (horas) => new Date(agora - horas * 3_600_000).toISOString()

const palmas = { id: 1721000, name: 'Palmas', state: 'TO' }
const cozinhas = ['Árabe', 'Brasileira', 'Italiana', 'Japonesa'].map((name, i) => ({ id: i + 1, slug: `c${i}`, name }))
const ana = { username: 'ana.silva', displayName: 'Ana Silva', city: palmas, avatarColor: 3, followersCount: 12, followingCount: 8, admin: true }
const bia = { username: 'bia', displayName: 'Bia Lopes', avatarColor: 1 }
const caio = { username: 'caio', displayName: 'Caio Moura', avatarColor: 2 }
const base = [
  ['Cantina Aurora', 'Plano Diretor Sul', 2, 87, 23],
  ['Peixaria do Cais', 'Graciosa', 1, 82, 11],
  ['Brasa Nova', 'Plano Diretor Norte', 1, null, 0],
]
const restaurantes = base.map(([name, neighborhood, c, rating, ratingCount], i) => ({
  id: `r${i + 1}`, name, neighborhood, address: `Quadra 10${i + 2} Sul, ${i + 10}`, city: palmas, cuisine: cozinhas[c], lat: -10.184, lng: -48.333, rating, ratingCount, status: i === 2 ? 'hidden' : 'active',
}))
const pratos = [['Tagliatelle ao ragu', 91, 12, bia], ['Tortelli de abóbora', 86, 8, caio], ['Tiramisù', 74, 3, bia], ['Burrata com tomate', null, 0, caio]].map(
  ([name, rating, ratingCount, addedBy], i) => ({ id: `p${i + 1}`, name, rating, ratingCount, addedBy }),
)
const avaliacoes = [
  { id: 'a1', author: bia, score: 95, comment: 'A massa chega no ponto e o ragu é bem apurado. Volto logo.' },
  { id: 'a2', author: caio, score: 90, comment: 'Porção generosa, dá para dividir.' },
]
const visitas = [
  { id: 'v1', author: bia, stars: 5, comment: 'A massa chega no ponto e o ragu é bem apurado. Volto logo.', dishes: [{ id: 'p1', name: 'Tagliatelle ao ragu', score: 95 }, { id: 'p3', name: 'Tiramisù', score: 80 }], createdAt: ha(26) },
  { id: 'v2', author: caio, stars: 4, comment: 'Casa cheia, mas o atendimento foi rápido.', dishes: [{ id: 'p2', name: 'Tortelli de abóbora', score: 85 }], createdAt: ha(50) },
].map((visita) => ({ ...visita, restaurant: restaurantes[0] }))
const pagina = (items) => ({ items, page: 0, size: 20, totalItems: items.length, totalPages: 1 })

function resposta(caminho, comPerfil) {
  if (caminho === '/api/me') return comPerfil ? [200, ana] : [404, { status: 404, detail: 'Perfil ainda não cadastrado' }]
  if (caminho.startsWith('/api/profiles/')) return [200, { ...ana, ...bia, admin: undefined }]
  if (caminho === '/api/cuisines') return [200, pagina(cozinhas)]
  if (caminho === '/api/cities') return [200, pagina([palmas])]
  if (caminho === '/api/feed') return [200, { items: visitas, nextCursor: null }]
  if (caminho === '/api/admin/restaurants') return [200, pagina(restaurantes)]
  if (caminho === '/api/restaurants') return [200, pagina(restaurantes.slice(0, 2))]
  if (caminho.endsWith('/dishes')) return [200, pagina(pratos)]
  if (caminho.endsWith('/ratings')) return [200, { items: avaliacoes, nextCursor: null }]
  if (caminho.endsWith('/visits')) return [200, { items: visitas, nextCursor: null }]
  if (caminho.startsWith('/api/restaurants/')) return [200, restaurantes[0]]
  return [404, { status: 404, detail: `sem simulação: ${caminho}` }]
}

const h1 = (nome) => (p) => p.getByRole('heading', { level: 1, name: nome }).waitFor()
const telas = {
  entrar: { rota: '/entrar', visitante: true, pronta: h1(/de novo/) },
  cadastro: { rota: '/cadastro', semPerfil: true, pronta: h1(/Complete seu/) },
  inicio: { rota: '/', pronta: h1(/provar hoje/) },
  buscar: { rota: '/buscar?q=ca', pronta: (p) => p.getByRole('link', { name: 'Cantina Aurora' }).waitFor() },
  restaurante: { rota: '/r/r1', pronta: (p) => p.getByText('Porção generosa').waitFor() },
  'nova-visita': { rota: '/nova-visita', pronta: async (p) => {
    await p.getByRole('searchbox', { name: 'Busque pelo nome ou bairro' }).fill('cant')
    await p.getByRole('button', { name: /Cantina Aurora/ }).click()
    await p.getByRole('combobox', { name: 'Nome do prato 1' }).fill('tag')
    await p.getByRole('option', { name: /Tagliatelle ao ragu/ }).click()
    await p.getByRole('textbox', { name: 'Nota do prato 1' }).fill('9,5')
    await p.getByRole('textbox', { name: 'Como foi a experiência?' }).fill('A massa chega no ponto e o ragu é bem apurado.')
  } },
  perfil: { rota: '/perfil', pronta: h1('Ana Silva') },
  'perfil-editar': { rota: '/perfil', pronta: (p) => p.getByRole('button', { name: 'Editar perfil' }).click() },
  'perfil-publico': { rota: '/u/bia', pronta: h1('Bia Lopes') },
  'equipe-lista': { rota: '/equipe/restaurantes', pronta: (p) => p.getByRole('article', { name: 'Brasa Nova' }).waitFor() },
  'equipe-novo': { rota: '/equipe/restaurantes/novo', pronta: h1('Novo restaurante') },
  'equipe-editar': { rota: '/equipe/restaurantes', pronta: async (p) => { await p.getByRole('link', { name: 'Editar Cantina Aurora' }).click(); await h1('Editar restaurante')(p) } },
  'em-breve': { rota: '/ranking', pronta: h1('Ranking') },
  'nao-encontrada': { rota: '/essa-pagina-nao-existe', pronta: (p) => p.getByText('não está no cardápio').waitFor() },
}
const variantes = [
  { nome: 'celular-claro', largura: 375, altura: 812, escala: 2, tema: 'claro' },
  { nome: 'celular-escuro', largura: 375, altura: 812, escala: 2, tema: 'escuro' },
  { nome: 'computador-claro', largura: 1440, altura: 900, escala: 1, tema: 'claro' },
]

mkdirSync(destino, { recursive: true })
const navegador = await chromium.launch()
const indice = {}
let falhas = 0

async function fotografar(nome, tela, variante) {
  const contexto = await navegador.newContext({ viewport: { width: variante.largura, height: variante.altura }, deviceScaleFactor: variante.escala, locale: 'pt-BR', reducedMotion: 'reduce', serviceWorkers: 'block' })
  const page = await contexto.newPage()
  page.setDefaultTimeout(15_000)
  try {
    await page.addInitScript((tema) => localStorage.setItem('tastebook:tema', tema), variante.tema)
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }
    const responder = (route, status, corpo) => route.fulfill({ status, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(corpo) })
    await page.route(/\/auth\/v1\//, (route) => responder(route, 200, {
      access_token: 'falso', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(agora / 1000) + 3600, refresh_token: 'falso',
      user: { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'ana@exemplo.com', app_metadata: {}, user_metadata: {}, created_at: ha(1) },
    }))
    await page.route(`${api}/**`, (route) => responder(route, ...resposta(new URL(route.request().url()).pathname, !tela.semPerfil)))
    await page.goto(site + tela.rota)
    if (!tela.visitante && nome !== 'nao-encontrada') {
      await page.getByLabel('E-mail').fill('ana@exemplo.com')
      await page.getByLabel('Senha', { exact: true }).fill('segredo123')
      await page.getByRole('button', { name: 'Entrar', exact: true }).click()
    }
    await tela.pronta(page)
    await page.mouse.move(0, 0)
    await page.evaluate(() => { document.activeElement?.blur(); return document.fonts.ready })
    const altura = await page.evaluate(() => document.documentElement.scrollHeight)
    await page.setViewportSize({ width: variante.largura, height: Math.max(variante.altura, altura) })
    await page.waitForTimeout(400)
    const arquivo = `${nome}-${variante.nome}.png`
    await page.screenshot({ path: join(destino, arquivo) })
    indice[arquivo] = { tela: nome, variante: variante.nome, w: variante.largura, h: Math.max(variante.altura, altura) }
  } catch (erro) {
    falhas += 1
    console.log('FALHOU', nome, variante.nome, page.url(), erro.message.split('\n')[0])
  }
  await contexto.close()
}

const fila = Object.entries(telas).filter(([nome]) => so.length === 0 || so.includes(nome)).flatMap(([nome, tela]) => variantes.map((variante) => [nome, tela, variante]))
await Promise.all(Array.from({ length: 4 }, async () => { while (fila.length) await fotografar(...fila.shift()) }))
await navegador.close()
writeFileSync(join(destino, 'indice.json'), JSON.stringify(indice, null, 1))
console.log(`${Object.keys(indice).length} fotos, ${falhas} falhas`)
process.exitCode = falhas ? 1 : 0
