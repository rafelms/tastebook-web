const curta = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' })
const comAno = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })

const umMinuto = 60_000
const umaHora = 60 * umMinuto
const umDia = 24 * umaHora

function inicioDoDia(data: Date) {
  return new Date(data.getFullYear(), data.getMonth(), data.getDate()).getTime()
}

export function tempoRelativo(dataIso: string, agora: Date = new Date()) {
  const data = new Date(dataIso)
  const passado = agora.getTime() - data.getTime()
  if (passado < umMinuto) {
    return 'agora'
  }
  if (passado < umaHora) {
    return `há ${Math.floor(passado / umMinuto)} min`
  }
  const dias = Math.round((inicioDoDia(agora) - inicioDoDia(data)) / umDia)
  if (dias === 0) {
    return `há ${Math.floor(passado / umaHora)} h`
  }
  if (dias === 1) {
    return 'ontem'
  }
  if (dias < 7) {
    return `há ${dias} dias`
  }
  return (data.getFullYear() === agora.getFullYear() ? curta : comAno).format(data)
}
