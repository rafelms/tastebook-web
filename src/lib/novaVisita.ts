export type EstadoNovaVisita = {
  restaurante: { id: string; nome: string }
  prato?: { id: string; nome: string }
  veioDaPagina?: boolean
}

export function lerItem(valor: unknown) {
  if (typeof valor !== 'object' || valor === null || !('id' in valor) || !('nome' in valor)) {
    return undefined
  }
  const { id, nome } = valor
  return typeof id === 'string' && id && typeof nome === 'string' ? { id, nome } : undefined
}

export function lerEstadoNovaVisita(estado: unknown): EstadoNovaVisita | undefined {
  if (typeof estado !== 'object' || estado === null || !('restaurante' in estado)) {
    return undefined
  }
  const restaurante = lerItem(estado.restaurante)
  if (!restaurante) {
    return undefined
  }
  return {
    restaurante,
    prato: 'prato' in estado ? lerItem(estado.prato) : undefined,
    veioDaPagina: 'veioDaPagina' in estado && estado.veioDaPagina === true,
  }
}
