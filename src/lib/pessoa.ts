export type Pessoa = {
  username?: string | null
  displayName?: string | null
  avatarColor?: number | null
}

export function nomeDaPessoa(pessoa: Pessoa | null | undefined) {
  return pessoa?.displayName ?? pessoa?.username ?? 'Conta apagada'
}
