import { Link, NavLink } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { Button } from '@/components/ui/button'
import { navItems } from './navItems'

export function SideNav() {
  const principal = navItems.filter((item) => !item.destaque)
  const acao = navItems.find((item) => item.destaque)
  return (
    <aside
      data-slot="menu-lateral"
      className="vidro vidro-medio fixed inset-y-4 left-4 z-30 hidden w-60 flex-col gap-4 overflow-y-auto rounded-[2rem] px-3 pt-5 pb-3 lg:flex"
    >
      <Link to="/" aria-label="Tastebook, início" className="flex min-h-11 items-center rounded-full px-3">
        <Logo className="[&_svg]:text-current" />
      </Link>
      <nav aria-label="Principal">
        <ul className="flex flex-col gap-1">
          {principal.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className="flex h-12 items-center gap-3 rounded-[1.25rem] px-4 font-medium transition-colors duration-200 hover:bg-selecionado aria-[current=page]:bg-selecionado aria-[current=page]:font-bold"
              >
                {({ isActive }) => (
                  <>
                    <Icon aria-hidden="true" className="size-5" strokeWidth={isActive ? 2.4 : 1.9} />
                    {label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      {acao && (
        <Button asChild className="w-full rounded-[1.25rem]">
          <Link to={acao.to}>
            <acao.icon aria-hidden="true" />
            {acao.label}
          </Link>
        </Button>
      )}
    </aside>
  )
}
