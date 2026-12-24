export function contar(total: number, singular: string, plural: string) {
  return `${new Intl.NumberFormat('pt-BR').format(total)} ${total === 1 ? singular : plural}`
}
