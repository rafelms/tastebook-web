import { Link, Outlet } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { BottomNav } from './BottomNav'
import { SideNav } from './SideNav'

export function AppShell() {
  return (
    <div className="min-h-dvh">
      <a
        href="#conteudo"
        className="sr-only z-50 rounded-full bg-primary px-4 py-3 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        Pular para o conteúdo
      </a>
      <SideNav />
      <header className="flex items-center justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))] lg:hidden">
        <Link to="/" aria-label="Tastebook, início" className="rounded-full">
          <Logo />
        </Link>
      </header>
      <main id="conteudo" className="px-5 pt-6 pb-32 lg:pt-10 lg:pb-12 lg:pl-[calc(16rem+2.5rem)] lg:pr-10">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}
