import { Link, NavLink } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { navItems } from './navItems'

export function SideNav() {
  const principal = navItems.filter((item) => !item.destaque)
  const acao = navItems.find((item) => item.destaque)
  return (
    <aside data-slot="menu-lateral" className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-8 border-r border-border px-5 py-8 lg:flex">
      <Link to="/" aria-label="Tastebook, início" className="rounded-full px-3">
        <Logo />
      </Link>
      <nav aria-label="Principal">
        <ul className="flex flex-col gap-1">
          {principal.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex h-12 items-center gap-3 rounded-full px-4 font-semibold transition-colors duration-200',
                    isActive ? 'bg-nav text-nav-foreground' : 'hover:bg-secondary',
                  )
                }
              >
                <Icon aria-hidden="true" className="size-5" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      {acao && (
        <Button asChild>
          <Link to={acao.to}>
            <acao.icon aria-hidden="true" />
            {acao.label}
          </Link>
        </Button>
      )}
    </aside>
  )
}
