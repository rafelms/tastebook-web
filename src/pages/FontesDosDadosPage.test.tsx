import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import avisoDaFoursquare from '@/lib/foursquare-notice.txt?raw'
import { aoChamar, limparApi } from '@/test/apiMock'
import { perfilDaAna } from '@/test/perfis'
import { renderRota } from '@/test/renderRota'
import { prepararSessao, sessaoFalsa } from '@/test/supabaseMock'

vi.mock('@/lib/supabase', () => import('@/test/supabaseMock'))
vi.mock('@/lib/api', () => import('@/test/apiMock'))

const publicos = import.meta.glob('../../public/licencas/*.html', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

function textoDaPagina(html: string) {
  const inicio = html.indexOf('<pre>') + '<pre>'.length
  const fim = html.indexOf('</pre>')
  return html.slice(inicio, fim).replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&')
}

function lerPublico(arquivo: string) {
  const texto = publicos[`../../public/licencas/${arquivo}`]
  if (texto === undefined) {
    throw new Error(`Arquivo público ausente: ${arquivo}`)
  }
  return texto
}

function item(itens: HTMLElement[], indice: number) {
  const encontrado = itens[indice]
  if (!encontrado) {
    throw new Error(`Item ${indice} ausente na lista`)
  }
  return encontrado
}

async function abrirFontes() {
  const resultado = renderRota('/fontes')
  await screen.findByRole('heading', { level: 1, name: 'Fontes dos dados' })
  return resultado
}

describe('Fontes dos dados', () => {
  beforeEach(() => {
    limparApi()
  })

  it('opens without a session and stays on the page', async () => {
    prepararSessao(null)
    const { router } = await abrirFontes()

    expect(router.state.location.pathname).toBe('/fontes')
  })

  it('opens for a person with a session but no profile yet, without going to /cadastro', async () => {
    prepararSessao(sessaoFalsa)
    aoChamar('GET', '/api/me', { status: 404, body: { status: 404, detail: 'Perfil ainda não cadastrado' } })
    const { router } = await abrirFontes()

    expect(router.state.location.pathname).toBe('/fontes')
  })

  it('opens for a person with a profile, without leaving the page', async () => {
    prepararSessao(sessaoFalsa)
    aoChamar('GET', '/api/me', { status: 200, body: perfilDaAna })
    const { router } = await abrirFontes()

    expect(router.state.location.pathname).toBe('/fontes')
  })

  it('tells that the data came from Overture Maps and was checked by the team', async () => {
    prepararSessao(null)
    await abrirFontes()

    expect(screen.getByText(/Parte dos restaurantes do Tastebook pode vir de dados abertos do/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Overture Maps' })).toHaveAttribute('href', 'https://overturemaps.org')
  })

  it('warns that the data was changed on 29/12/2026', async () => {
    prepararSessao(null)
    await abrirFontes()

    expect(
      screen.getByText(
        'Os dados foram alterados em 29/12/2026: selecionamos locais de Palmas, adaptamos o tipo de comida, o bairro e o CEP, e a equipe pode corrigir as informações.',
      ),
    ).toBeInTheDocument()
  })

  it('lists the four sources with their licences', async () => {
    prepararSessao(null)
    await abrirFontes()
    const lista = screen.getByRole('list')
    const itens = within(lista).getAllByRole('listitem')

    expect(itens.map((itemDaLista) => itemDaLista.querySelector('p')?.textContent)).toEqual(['Meta', 'Microsoft', 'Foursquare', 'AllThePlaces'])
    expect(within(item(itens, 0)).getByText('Licença CDLA-Permissive-2.0')).toBeInTheDocument()
    expect(within(item(itens, 1)).getByText('Licença CDLA-Permissive-2.0')).toBeInTheDocument()
    expect(within(item(itens, 2)).getByText('Licença Apache-2.0')).toBeInTheDocument()
    expect(within(item(itens, 3)).getByText('Licença CC0-1.0')).toBeInTheDocument()
  })

  it('links each licence to its text and to its official page', async () => {
    prepararSessao(null)
    await abrirFontes()
    const itens = within(screen.getByRole('list')).getAllByRole('listitem')

    for (const indice of [0, 1]) {
      expect(within(item(itens, indice)).getByRole('link', { name: 'Texto da licença' })).toHaveAttribute('href', '/licencas/cdla-permissive-2.0.html')
      expect(within(item(itens, indice)).getByRole('link', { name: 'Página oficial' })).toHaveAttribute('href', 'https://cdla.dev/permissive-2-0/')
    }
    expect(within(item(itens, 2)).getByRole('link', { name: 'Texto da licença' })).toHaveAttribute('href', '/licencas/apache-2.0.html')
    expect(within(item(itens, 2)).getByRole('link', { name: 'Página oficial' })).toHaveAttribute('href', 'https://www.apache.org/licenses/LICENSE-2.0')
    expect(within(item(itens, 3)).queryByRole('link', { name: 'Texto da licença' })).not.toBeInTheDocument()
    expect(within(item(itens, 3)).getByRole('link', { name: 'Página oficial' })).toHaveAttribute('href', 'https://creativecommons.org/publicdomain/zero/1.0/')
  })

  it('shows the Foursquare NOTICE in full, in English, as it is in the API copy', async () => {
    prepararSessao(null)
    await abrirFontes()
    const aviso = document.querySelector<HTMLPreElement>('pre')

    expect(aviso).toHaveAttribute('lang', 'en')
    expect(aviso?.textContent).toBe(avisoDaFoursquare)
    expect(aviso?.textContent).toContain('The Foursquare OS Places dataset (the “Data”) is licensed under the Apache License, Version 2.0')
    expect(aviso?.textContent).toContain('We also encourage you to join our Placemaker community')
  })

  it('serves each licence as an HTML page with utf-8 and the full text', () => {
    expect(Object.keys(publicos).sort()).toEqual(['../../public/licencas/apache-2.0.html', '../../public/licencas/cdla-permissive-2.0.html'])
    for (const arquivo of ['apache-2.0.html', 'cdla-permissive-2.0.html']) {
      expect(lerPublico(arquivo)).toContain('<meta charset="utf-8">')
      expect(lerPublico(arquivo)).toContain('<html lang="en">')
      expect(lerPublico(arquivo)).toContain(':root{color-scheme:light dark}')
      expect(lerPublico(arquivo)).toContain('<a href="/fontes" lang="pt-BR" class="voltar">Voltar para Fontes dos dados</a>')
    }
    expect(textoDaPagina(lerPublico('apache-2.0.html'))).toMatch(/^\s+Apache License\n\s+Version 2\.0, January 2004/)
    expect(textoDaPagina(lerPublico('cdla-permissive-2.0.html'))).toMatch(/^This is the Community Data License Agreement – Permissive, Version 2\.0/)
    expect(textoDaPagina(lerPublico('cdla-permissive-2.0.html'))).toContain('5.4. “Results” means any outcome obtained by computational analysis of Data')
  })

  it('links back to the start on a direct link', async () => {
    prepararSessao(null)
    await abrirFontes()

    expect(screen.getByRole('button', { name: 'Voltar' })).toBeInTheDocument()
  })
})

describe('links to Fontes dos dados', () => {
  beforeEach(() => {
    limparApi()
  })

  it('appears at the end of the sign-in screen', async () => {
    prepararSessao(null)
    renderRota('/entrar')
    await screen.findByRole('button', { name: 'Entrar' })

    expect(screen.getByRole('link', { name: 'Fontes dos dados' })).toHaveAttribute('href', '/fontes')
  })

  it('appears on the profile page', async () => {
    prepararSessao(sessaoFalsa)
    aoChamar('GET', '/api/me', { status: 200, body: perfilDaAna })
    renderRota('/perfil')
    await screen.findByRole('heading', { level: 1, name: perfilDaAna.displayName })

    expect(screen.getByRole('link', { name: 'Fontes dos dados' })).toHaveAttribute('href', '/fontes')
  })
})
