import { NavLink } from 'react-router'
import { navItems } from './navItems'

export function BottomNav() {
  const principais = navItems.filter((item) => !item.destaque)
  const acao = navItems.find((item) => item.destaque)

  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 px-[16px] pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <div className="mx-auto flex max-w-md items-center gap-[8px]">
        <ul className="vidro flex min-w-0 flex-1 rounded-full p-[3px]">
          {principais.map(({ to, label, icon: Icon }) => (
            <li key={to} className="min-w-0 flex-1">
              <NavLink
                to={to}
                end={to === '/'}
                className="flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-full text-[length:clamp(12px,0.75rem,3.75vw)] leading-none font-medium transition-colors duration-200 focus-visible:-outline-offset-3 focus-visible:outline-foreground aria-[current=page]:bg-selecionado aria-[current=page]:font-bold"
              >
                {({ isActive }) => (
                  <>
                    <Icon aria-hidden="true" className="size-[24px]" strokeWidth={isActive ? 2.4 : 1.9} />
                    <span>{label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
        {acao && (
          <NavLink
            to={acao.to}
            className="flex size-[64px] shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-acao transition-colors duration-200 focus-visible:-outline-offset-4 focus-visible:outline-primary-foreground contrast-more:border-2 contrast-more:border-foreground"
          >
            <acao.icon aria-hidden="true" className="size-[28px]" strokeWidth={2.4} />
            <span className="sr-only">{acao.label}</span>
          </NavLink>
        )}
      </div>
    </nav>
  )
}
