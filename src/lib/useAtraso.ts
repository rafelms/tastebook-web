import { useEffect, useState } from 'react'

export function useAtraso(tempo: number) {
  const [passou, setPassou] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setPassou(true), tempo)
    return () => window.clearTimeout(timer)
  }, [tempo])

  return passou
}
