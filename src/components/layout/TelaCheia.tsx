import type { ReactNode, RefObject } from 'react'
import { BrandMark } from '@/components/brand/BrandMark'
import { cn } from '@/lib/utils'

type TelaCheiaProps = {
  titulo: string
  tituloRef?: RefObject<HTMLHeadingElement | null>
  mensagem: ReactNode
  alerta?: boolean
  semCasca?: boolean
  children?: ReactNode
}

export function TelaCheia({ titulo, tituloRef, mensagem, alerta = false, semCasca = false, children }: TelaCheiaProps) {
  const Elemento = semCasca ? 'main' : 'div'

  return (
    <Elemento
      id={semCasca ? 'conteudo' : undefined}
      data-slot="topo"
      className={cn(
        'relative flex flex-col justify-end bg-topo px-[min(1.5rem,7.5vw)] text-topo-texto lg:justify-center lg:pb-20',
        semCasca
          ? 'min-h-dvh pt-16 pb-10 lg:pl-40'
          : '-mx-(--margem) -mt-6 -mb-6 min-h-[calc(100dvh-6.5rem)] pt-[calc(max(1.25rem,env(safe-area-inset-top))+3.75rem)] pb-9 lg:-mt-10 lg:-mr-10 lg:-mb-12 lg:-ml-[calc(16rem+2.5rem)] lg:min-h-dvh lg:pl-[22.5rem]',
      )}
    >
      <div aria-hidden="true" data-slot="forma-do-topo" className="pointer-events-none absolute inset-0 overflow-hidden">
        <BrandMark className="absolute top-24 -right-28 h-[38.75rem] w-auto text-topo-forma lg:top-15 lg:right-15 lg:h-[56rem]" />
      </div>
      <div className="@container relative flex flex-col items-start">
        <h1
          ref={tituloRef}
          tabIndex={tituloRef ? -1 : undefined}
          className="max-w-[9em] text-[length:min(3.25rem,13vw,16cqw)] leading-[0.98] font-extrabold tracking-[-0.04em] wrap-anywhere lg:text-[length:min(5.5rem,15cqw)]"
        >
          {titulo}
        </h1>
        <p role={alerta ? 'alert' : undefined} className="mt-4 mb-6 max-w-[18.75rem] text-lg">
          {mensagem}
        </p>
        {children && <div className="flex max-w-full flex-wrap gap-3 [&_[data-slot=button]]:px-[min(1.5rem,9cqw)]">{children}</div>}
      </div>
    </Elemento>
  )
}
