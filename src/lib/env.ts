type EnvName = 'VITE_API_URL' | 'VITE_SUPABASE_URL' | 'VITE_SUPABASE_PUBLISHABLE_KEY'

export function readEnv(name: EnvName, source: Record<string, string | undefined> = import.meta.env): string {
  const value = source[name]?.trim()
  if (!value) {
    throw new Error(`Variável de ambiente ${name} não definida`)
  }
  return value
}
