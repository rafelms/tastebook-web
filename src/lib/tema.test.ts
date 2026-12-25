import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import paginaInicial from '../../index.html?raw'
import scriptInicial from '../../public/tema.js?raw'
import { acompanharSistema, aplicarTema, chaveDoTema, escolherTema, lerTema, temaAtual } from './tema'

const raiz = document.documentElement

function simularSistema(escuro: boolean) {
  const ouvintes = new Set<() => void>()
  const consulta = {
    matches: escuro,
    addEventListener: (_evento: string, ouvinte: () => void) => ouvintes.add(ouvinte),
    removeEventListener: (_evento: string, ouvinte: () => void) => ouvintes.delete(ouvinte),
  }
  vi.stubGlobal('matchMedia', () => consulta)
  return (novo: boolean) => {
    consulta.matches = novo
    ouvintes.forEach((ouvinte) => ouvinte())
  }
}

function bloquearArmazenamento() {
  vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
    throw new DOMException('bloqueado', 'SecurityError')
  })
}

const corDaBarra = () => document.querySelector('meta[name="theme-color"]')?.getAttribute('content')

beforeEach(() => {
  localStorage.clear()
  raiz.className = ''
  delete raiz.dataset.tema
  document.head.innerHTML = '<meta name="theme-color" content="#C8481D">'
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const carregadores = [
  ['tema.ts', () => aplicarTema(lerTema())],
  ['public/tema.js', () => new Function(scriptInicial)()],
] as const

describe.each(carregadores)('theme on opening with %s', (_nome, carregar) => {
  it.each([
    [null, true, 'claro', false, '#C8481D'],
    ['claro', true, 'claro', false, '#C8481D'],
    ['escuro', false, 'escuro', true, '#8F3414'],
    ['sistema', true, 'sistema', true, '#8F3414'],
    ['sistema', false, 'sistema', false, '#C8481D'],
    ['roxo', true, 'claro', false, '#C8481D'],
  ])('applies %s with the system dark=%s', (salvo, sistemaEscuro, tema, escuro, cor) => {
    simularSistema(sistemaEscuro)
    if (salvo) {
      localStorage.setItem(chaveDoTema, salvo)
    }

    carregar()

    expect(raiz.dataset.tema).toBe(tema)
    expect(raiz.classList.contains('dark')).toBe(escuro)
    expect(corDaBarra()).toBe(cor)
  })

  it('uses the light theme when storage is unavailable', () => {
    simularSistema(true)
    bloquearArmazenamento()

    carregar()

    expect(raiz.dataset.tema).toBe('claro')
    expect(raiz).not.toHaveClass('dark')
  })
})

describe('theme choice', () => {
  it('applies and saves the choice', () => {
    escolherTema('escuro')

    expect(raiz).toHaveClass('dark')
    expect(localStorage.getItem(chaveDoTema)).toBe('escuro')
  })

  it('keeps the choice during the visit when storage is unavailable', () => {
    bloquearArmazenamento()

    escolherTema('escuro')

    expect(raiz).toHaveClass('dark')
    expect(temaAtual()).toBe('escuro')
  })

  it('follows the system while "sistema" is chosen', () => {
    const mudarSistema = simularSistema(false)
    escolherTema('sistema')
    const parar = acompanharSistema()

    mudarSistema(true)
    expect(raiz).toHaveClass('dark')
    expect(corDaBarra()).toBe('#8F3414')

    mudarSistema(false)
    expect(raiz).not.toHaveClass('dark')
    parar()
  })

  it.each(['claro', 'escuro'] as const)('ignores the system when %s is chosen', (tema) => {
    const mudarSistema = simularSistema(tema === 'claro' ? false : true)
    escolherTema(tema)
    const parar = acompanharSistema()

    mudarSistema(tema === 'claro')

    expect(raiz.classList.contains('dark')).toBe(tema === 'escuro')
    parar()
  })
})

describe('theme before the app loads', () => {
  it('has index.html run /tema.js in the head, without waiting', () => {
    const documento = new DOMParser().parseFromString(paginaInicial, 'text/html')

    const script = documento.head.querySelector('script[src="/tema.js"]')

    expect(script).not.toBeNull()
    expect(script?.getAttributeNames()).toEqual(['src'])
  })
})
