export type ItemMarcado = { elemento: HTMLElement; visivelAntes: boolean }

const seletorDaBarra = '[role=region][aria-label="Ações da seleção"]'

export function estaAVista(elemento: HTMLElement, limiteInferior: number) {
  const caixa = elemento.getBoundingClientRect()
  return caixa.bottom > 0 && caixa.top < Math.min(limiteInferior, window.innerHeight)
}

export function estaAVistaAntesDaBarra(elemento: HTMLElement) {
  const barra = document.querySelector<HTMLElement>(seletorDaBarra)
  return estaAVista(elemento, barra ? barra.getBoundingClientRect().top : window.innerHeight)
}

function topoDoQueCobreORodape() {
  const barra = document.querySelector<HTMLElement>(seletorDaBarra)
  if (barra) {
    return barra.getBoundingClientRect().top
  }
  const toposNoRodape = Array.from(document.querySelectorAll("nav[aria-label='Principal']"), (navegacao) => navegacao.getBoundingClientRect())
    .filter((caixa) => caixa.height > 0 && caixa.top > window.innerHeight / 2)
    .map((caixa) => caixa.top)
  return Math.min(window.innerHeight, ...toposNoRodape)
}

export function estaInteiroAVista(elemento: HTMLElement) {
  const caixa = elemento.getBoundingClientRect()
  return caixa.top >= 0 && caixa.bottom <= topoDoQueCobreORodape() + 0.5
}

export function focarAVista(elemento: HTMLElement | null | undefined) {
  if (!elemento) {
    return
  }
  elemento.focus({ preventScroll: true })
  if (!elemento.closest(seletorDaBarra) && !estaInteiroAVista(elemento)) {
    elemento.scrollIntoView?.({ block: 'nearest' })
  }
}
