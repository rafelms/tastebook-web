const nota = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

export function formatNota(valor: number) {
  return nota.format(valor)
}
