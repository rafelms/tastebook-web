export const avatarCores = [
  { nome: 'Brasa', classe: 'bg-brand text-ink' },
  { nome: 'Mostarda', classe: 'bg-mustard text-ink' },
  { nome: 'Sálvia', classe: 'bg-sage text-ink' },
  { nome: 'Baunilha', classe: 'bg-accent text-accent-foreground ring-1 ring-input' },
  { nome: 'Terracota', classe: 'bg-primary text-primary-foreground' },
  { nome: 'Carvão', classe: 'bg-ink text-cream dark:ring-1 dark:ring-input' },
  { nome: 'Areia', classe: 'bg-secondary text-secondary-foreground ring-1 ring-input' },
  { nome: 'Oliva', classe: 'bg-oliva text-primary-foreground' },
] as const

const tonsAutomaticos = 4

export function tomDoAvatar(nome: string, cor?: number) {
  if (cor !== undefined && avatarCores[cor]) {
    return cor
  }
  const soma = [...nome].reduce((total, letra) => total + letra.charCodeAt(0), 0)
  return soma % tonsAutomaticos
}
