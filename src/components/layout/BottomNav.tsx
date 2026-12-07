import { NavLink } from 'react-router'
import { cn } from '@/lib/utils'
import { navItems } from './navItems'

export function BottomNav() {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <ul className="mx-auto flex h-16 max-w-md items-center justify-between rounded-full bg-nav px-2 text-nav-foreground shadow-lg shadow-ink/20">
        {navItems.map(({ to, label, icon: Icon, destaque }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex h-12 min-w-12 items-center justify-center gap-2 rounded-full transition-[background-color,padding] duration-200',
                  destaque && 'bg-primary text-primary-foreground',
                  !destaque && isActive && 'bg-background px-4 text-foreground',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon aria-hidden="true" className="size-6" />
                  <span className={cn('text-sm font-semibold', (destaque || !isActive) && 'sr-only')}>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
