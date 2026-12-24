export const temas = ['claro', 'escuro', 'sistema'] as const

export type Tema = (typeof temas)[number]

export const chaveDoTema = 'tastebook:tema'

const temaPadrao: Tema = 'claro'
const consultaDoEscuro = '(prefers-color-scheme: dark)'
const corDaBarra = { claro: '#F6EFE6', escuro: '#1F1B18' }

function ehTema(valor: unknown): valor is Tema {
  return temas.some((tema) => tema === valor)
}

export function lerTema(): Tema {
  try {
    const salvo = window.localStorage.getItem(chaveDoTema)
    return ehTema(salvo) ? salvo : temaPadrao
  } catch {
    return temaPadrao
  }
}

export function temaAtual(): Tema {
  const aplicado = document.documentElement.dataset.tema
  return ehTema(aplicado) ? aplicado : lerTema()
}

export function aplicarTema(tema: Tema) {
  const escuro = tema === 'escuro' || (tema === 'sistema' && window.matchMedia?.(consultaDoEscuro).matches === true)
  const raiz = document.documentElement
  raiz.dataset.tema = tema
  raiz.classList.toggle('dark', escuro)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', escuro ? corDaBarra.escuro : corDaBarra.claro)
}

export function escolherTema(tema: Tema) {
  aplicarTema(tema)
  try {
    window.localStorage.setItem(chaveDoTema, tema)
  } catch {
    return
  }
}

export function acompanharSistema() {
  const consulta = window.matchMedia?.(consultaDoEscuro)
  const aoMudar = () => {
    if (temaAtual() === 'sistema') {
      aplicarTema('sistema')
    }
  }
  consulta?.addEventListener('change', aoMudar)
  return () => consulta?.removeEventListener('change', aoMudar)
}
