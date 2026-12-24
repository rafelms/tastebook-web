import { useEffect, useState } from 'react'

export function useDebouncedValue<T>(valor: T, atrasoMs: number): T {
  const [atrasado, setAtrasado] = useState(valor)

  useEffect(() => {
    const timer = window.setTimeout(() => setAtrasado(valor), atrasoMs)
    return () => window.clearTimeout(timer)
  }, [valor, atrasoMs])

  return atrasado
}
