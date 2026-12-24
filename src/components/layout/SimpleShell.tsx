import type { ReactNode } from 'react'
import { Outlet } from 'react-router'
import { Logo } from '@/components/brand/Logo'

export function SimpleShell({ children }: { children?: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <header className="mx-auto w-full max-w-lg">
        <Logo />
      </header>
      <main id="conteudo" className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center py-8">
        <div className="lg:rounded-2xl lg:border lg:border-border lg:bg-card lg:p-10">
          {children ?? <Outlet />}
        </div>
      </main>
    </div>
  )
}
