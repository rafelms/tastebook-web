import { CircleCheck } from 'lucide-react'
import { Fragment } from 'react'
import { Alert } from '@/components/ui/alert'

export function AvisoFixo({ texto, chave }: { texto?: string; chave?: number }) {
  return (
    <div
      role="status"
      aria-label="Aviso"
      className="pointer-events-none fixed top-[max(0.75rem,env(safe-area-inset-top))] right-[min(1rem,5vw)] left-[min(1rem,5vw)] z-30 flex flex-wrap gap-y-2 lg:top-4 lg:left-auto lg:max-w-xs"
    >
      {texto && (
        <Fragment key={chave}>
          <span
            aria-hidden="true"
            className="h-11 w-[min(10rem,100%)] shrink-0 max-lg:[body:has([data-voltar-fixo])_&]:h-12 max-lg:[body:has([data-voltar-fixo])_&]:w-14 lg:hidden"
          />
          <div className="flex min-w-0 flex-[1_1_7.5rem] items-start justify-end max-lg:[body:has([data-voltar-fixo])_&]:justify-center">
            <Alert data-aviso-fixo variant="flutuante" className="pointer-events-auto">
              <CircleCheck aria-hidden="true" className="size-[min(1rem,5vw)]" />
              <p className="min-w-0 wrap-anywhere">{texto}</p>
            </Alert>
          </div>
          <span aria-hidden="true" className="hidden w-13 shrink-0 max-lg:[body:has([data-voltar-fixo])_&]:block" />
        </Fragment>
      )}
    </div>
  )
}
