import { expect, test, type Page } from '@playwright/test'
import { apiUrl, entrar, perfilDaAna, responder, simularLogin, simularMeuPerfil } from './simulacao.ts'

const palmas = { id: 1721000, name: 'Palmas', state: 'TO' }
const pizza = { id: 10, slug: 'pizza', name: 'Pizza' }

function candidatoFicticio(numero: number) {
  return {
    id: `local-${numero}`,
    source: 'overture',
    sourceId: `origem-${numero}`,
    name: `Restaurante Exemplo ${numero}`,
    address: `Quadra ${100 + numero} Sul, 10`,
    neighborhood: null,
    postalCode: '77001000',
    city: palmas,
    cuisine: pizza,
    lat: -10.18,
    lng: -48.33,
    confidence: 0.9,
    status: 'pending',
    warnings: [],
  }
}

function arquivoFicticio() {
  const items = [1, 2].map((numero) => ({
    source: 'overture',
    sourceId: `origem-${numero}`,
    name: `Restaurante Exemplo ${numero}`,
    cityId: palmas.id,
    cuisineId: pizza.id,
    lat: -10.18,
    lng: -48.33,
    confidence: 0.9,
    address: `Quadra ${100 + numero} Sul, 10`,
    postalCode: '77001000',
  }))
  return JSON.stringify({ release: '2026-01-01.0', geradoEm: '2026-01-01T00:00:00Z', items })
}

async function simularCandidatos(page: Page) {
  const candidatos = new Map<string, Record<string, unknown> & { status: string }>()
  const envios: { metodo: string; caminho: string; corpo?: unknown }[] = []
  await page.route(`${apiUrl}/api/cuisines**`, (route) => responder(route, 200, { items: [pizza] }))
  await page.route(`${apiUrl}/api/cities**`, (route) => responder(route, 200, { items: [palmas] }))
  await page.route(/\/api\/admin\/restaurant-candidates/, async (route) => {
    const pedido = route.request()
    const caminho = new URL(pedido.url()).pathname
    const metodo = pedido.method()
    if (metodo === 'GET') {
      const situacao = new URL(pedido.url()).searchParams.get('status') ?? 'pending'
      const items = [...candidatos.values()].filter((item) => item.status === situacao)
      await responder(route, 200, { items, page: 0, size: 20, totalItems: items.length, totalPages: 1 })
      return
    }
    const corpo = pedido.postDataJSON() as Record<string, unknown> | null
    envios.push({ metodo, caminho, corpo: corpo ?? undefined })
    if (metodo === 'POST' && caminho.endsWith('/approve')) {
      const ids = (corpo?.ids as string[] | undefined) ?? []
      for (const id of ids) {
        const item = candidatos.get(id)
        if (item) {
          candidatos.set(id, { ...item, status: 'approved' })
        }
      }
      await responder(route, 200, { done: ids.length, failures: [] })
      return
    }
    if (metodo === 'POST' && (caminho.endsWith('/restore') || caminho.endsWith('/discard'))) {
      await responder(route, 200, { done: 0, failures: [] })
      return
    }
    if (metodo === 'POST') {
      const itens = (corpo?.items as Record<string, unknown>[]) ?? []
      for (const [indice, item] of itens.entries()) {
        candidatos.set(`local-${indice + 1}`, { ...candidatoFicticio(indice + 1), ...item, id: `local-${indice + 1}`, status: 'pending' })
      }
      await responder(route, 200, { received: itens.length, created: itens.length, ignored: 0 })
      return
    }
    if (metodo === 'PATCH' && caminho.endsWith('/restaurant-candidates')) {
      await responder(route, 200, { done: 0, failures: [] })
      return
    }
    const id = caminho.split('/').pop() ?? ''
    const item = candidatos.get(id)
    if (item && metodo === 'PATCH') {
      const mudancas = corpo ?? {}
      const atualizado = { ...item, ...mudancas, neighborhood: (mudancas.neighborhood as string | undefined) ?? item.neighborhood }
      candidatos.set(id, atualizado)
      await responder(route, 200, atualizado)
      return
    }
    await responder(route, 404, { status: 404, detail: 'Local não encontrado' })
  })
  return envios
}

test('an admin imports a file, corrects a local and approves it', async ({ page }) => {
  const envios = await simularCandidatos(page)
  await simularLogin(page)
  await simularMeuPerfil(page, { ...perfilDaAna, admin: true })
  await page.goto('/perfil')
  await entrar(page)
  await expect(page.getByRole('heading', { level: 1, name: perfilDaAna.displayName })).toBeVisible()

  await page.goto('/equipe/locais')
  await expect(page.getByRole('heading', { level: 1, name: 'Locais importados' })).toBeVisible()
  await page.locator('input[type=file]').setInputFiles({ name: 'locais.json', mimeType: 'application/json', buffer: Buffer.from(arquivoFicticio()) })
  await expect(page.getByRole('heading', { level: 2, name: 'Importação concluída' })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Selecionar Restaurante Exemplo 2' })).toBeVisible()

  await page.getByRole('listitem').filter({ hasText: 'Restaurante Exemplo 1' }).getByRole('button', { name: /Corrigir/ }).click()
  await page.getByLabel('Bairro').fill('Plano Diretor Sul')
  await page.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByRole('heading', { name: 'Corrigir local' })).toBeHidden()
  expect(envios.at(-1)).toMatchObject({ metodo: 'PATCH', corpo: { neighborhood: 'Plano Diretor Sul' } })

  await page.getByRole('checkbox', { name: 'Selecionar Restaurante Exemplo 1', exact: true }).click()
  await page.getByRole('checkbox', { name: 'Selecionar Restaurante Exemplo 2', exact: true }).click()
  await page.getByRole('button', { name: 'Corrigir', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Corrigir vários' })).toBeVisible()
  await page.getByRole('combobox', { name: 'Tipo de comida' }).click()
  await page.getByRole('option', { name: 'Pizza' }).click()
  await page.getByRole('button', { name: 'Salvar nos 2' }).click()
  await expect(page.getByRole('heading', { name: 'Corrigir vários' })).toBeHidden()
  expect(envios.at(-1)).toMatchObject({ metodo: 'PATCH', corpo: { ids: ['local-1', 'local-2'], cuisineId: 10 } })

  await page.getByRole('checkbox', { name: 'Selecionar Restaurante Exemplo 1' }).click()
  await page.getByRole('checkbox', { name: 'Selecionar Restaurante Exemplo 2' }).click()
  await page.getByRole('button', { name: 'Aprovar' }).click()
  await expect(page.getByRole('heading', { level: 2, name: '2 aprovados.' })).toBeVisible()
  expect(envios.at(-1)).toMatchObject({ metodo: 'POST', corpo: { ids: ['local-1', 'local-2'] } })
})
