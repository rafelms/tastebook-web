const cepDeTeste = '77000000'

export function digitosDoCep(texto: string) {
  return texto.replace(/\D/g, '').slice(0, 8)
}

export function cepDoTexto(texto: string) {
  const encontrado = /(?<!\d)(\d{5}-\d{3}|\d{8})(?!\d)/.exec(texto)?.[1]
  return encontrado ? digitosDoCep(encontrado) : undefined
}

export function formatarCep(texto: string) {
  const digitos = digitosDoCep(texto)
  return digitos.length > 5 ? `${digitos.slice(0, 5)}-${digitos.slice(5)}` : digitos
}

export function posicaoDoCursor(bruto: string, posicao: number, formatado: string) {
  const digitosAntes = digitosDoCep(bruto.slice(0, posicao)).length
  if (digitosAntes === 0) {
    return 0
  }
  let contados = 0
  for (let indice = 0; indice < formatado.length; indice++) {
    if (/\d/.test(formatado.charAt(indice))) {
      contados++
      if (contados === digitosAntes) {
        return indice + 1
      }
    }
  }
  return formatado.length
}

export function erroDoCep(texto: string) {
  const digitos = digitosDoCep(texto)
  if (digitos.length === 0) {
    return 'Digite o CEP.'
  }
  if (digitos.length < 8) {
    return 'Digite os 8 números do CEP.'
  }
  if (digitos === cepDeTeste) {
    return 'Digite um CEP válido.'
  }
  return undefined
}
