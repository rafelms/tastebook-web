import type { ReactNode } from 'react'
import { Outlet } from 'react-router'
import { BrandMark } from '@/components/brand/BrandMark'
import { Logo } from '@/components/brand/Logo'
import { cn } from '@/lib/utils'

type SimpleShellProps = {
  larga?: boolean
  reservada?: boolean
  children?: ReactNode
}

export function SimpleShell({ larga = false, reservada = false, children }: SimpleShellProps) {
  return (
    <div className="relative flex min-h-dvh flex-col bg-campo px-[min(0.75rem,3.75vw)] pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] text-campo-texto">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <BrandMark className="absolute -top-12 -right-24 h-[35rem] w-auto text-forma lg:-top-10 lg:right-auto lg:left-80 lg:h-[62rem]" />
      </div>
      <header className="relative px-2 lg:absolute lg:top-8 lg:left-10 lg:px-0">
        <Logo className="[&_svg]:text-current" />
      </header>
      <main id="conteudo" className={cn('relative flex flex-1 flex-col justify-end lg:justify-center', larga ? 'pt-4 lg:py-10' : 'pt-8 lg:py-12')}>
        <div
          data-slot="folha"
          className={cn(
            'vidro vidro-denso mx-auto w-full max-w-lg rounded-[2.25rem] px-(--margem) pt-6 pb-4 lg:rounded-[2.5rem] lg:p-9',
            larga ? 'lg:max-w-[35rem]' : 'lg:max-w-[27.5rem]',
            reservada && 'folha-reservada',
          )}
        >
          {children ?? <Outlet />}
        </div>
      </main>
    </div>
  )
}
