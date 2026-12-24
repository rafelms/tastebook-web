export function temSessaoGuardada() {
  try {
    return Object.keys(window.localStorage).some((chave) => /^sb-.+-auth-token$/.test(chave))
  } catch {
    return false
  }
}
