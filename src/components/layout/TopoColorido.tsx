import type { ReactNode } from 'react'
import { BrandMark } from '@/components/brand/BrandMark'
import { cn } from '@/lib/utils'

type TopoColoridoProps = {
  tom?: number | 'neutro'
  comVoltar?: boolean
  className?: string
  classeDaForma?: string
  children: ReactNode
}

export function TopoColorido({ tom, comVoltar = false, className, classeDaForma, children }: TopoColoridoProps) {
  return (
    <div
      data-slot="topo"
      data-tom={tom}
      className={cn(
        'relative -mx-(--margem) -mt-6 bg-topo px-(--margem) pb-6 text-topo-texto lg:-mt-10 lg:-mr-10 lg:-ml-[calc(16rem+2.5rem)] lg:pt-10 lg:pr-10 lg:pb-9 lg:pl-[calc(16rem+2.5rem)]',
        comVoltar ? 'pt-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)]' : 'pt-[calc(max(1.25rem,env(safe-area-inset-top))+3.75rem)]',
        className,
      )}
    >
      <div aria-hidden="true" data-slot="forma-do-topo" className="pointer-events-none absolute inset-0 overflow-hidden">
        <BrandMark
          className={cn(
            'absolute -top-9 -right-24 h-[27rem] w-auto text-topo-forma lg:-top-18 lg:right-10 lg:h-[39rem]',
            classeDaForma,
          )}
        />
      </div>
      <div className="relative">{children}</div>
    </div>
  )
}
