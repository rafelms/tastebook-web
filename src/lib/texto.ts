export function normalizarTexto(texto: string) {
  return texto.replace(/\r\n|[\t\n\r]/g, ' ')
}
