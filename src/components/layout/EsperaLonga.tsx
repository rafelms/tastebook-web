import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { EsperaContext } from '@/lib/espera'

const limite = 5000

export function EsperaLonga({ children }: { children: ReactNode }) {
  const [esperas, setEsperas] = useState(0)
  const [conferencias, setConferencias] = useState(0)
  const [rodada, setRodada] = useState(0)
  const [demorou, setDemorou] = useState<number>()
  const { pathname } = useLocation()
  const [rota, setRota] = useState(pathname)
  const esperando = esperas > 0

  if (rota !== pathname) {
    setRota(pathname)
    if (conferencias === 0) {
      setRodada(rodada + 1)
    }
  }

  const registrar = useCallback((conferencia: boolean) => {
    const somar = (valor: number) => {
      setEsperas((atual) => atual + valor)
      if (conferencia) {
        setConferencias((atual) => atual + valor)
      }
    }
    somar(1)
    return () => somar(-1)
  }, [])

  useEffect(() => {
    if (!esperando) {
      return
    }
    const timer = window.setTimeout(() => setDemorou(rodada), limite)
    return () => {
      window.clearTimeout(timer)
      setDemorou(undefined)
    }
  }, [esperando, rodada])

  return (
    <EsperaContext value={registrar}>
      {children}
      <div
        data-slot="espera-longa"
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed inset-x-4 top-[max(0.5rem,env(safe-area-inset-top))] z-30 mx-auto max-w-md max-lg:[body:has([data-voltar-fixo])_&]:top-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)] lg:top-1 lg:[body:has([data-slot=menu-lateral])_&]:left-68"
      >
        {esperando && demorou === rodada && (
          <p className="vidro vidro-denso rounded-2xl px-4 py-3 text-center text-sm font-medium lg:py-2">
            Estamos acordando a cozinha. Pode levar um minutinho.
          </p>
        )}
      </div>
    </EsperaContext>
  )
}
