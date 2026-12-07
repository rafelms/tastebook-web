import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

type ChipProps = ComponentProps<'button'> & { selected?: boolean }

export function Chip({ className, selected = false, ...props }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      data-slot="chip"
      className={cn(
        'inline-flex h-11 shrink-0 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold transition-colors duration-200',
        selected
          ? 'border-nav bg-nav text-nav-foreground'
          : 'border-border bg-card text-foreground hover:bg-secondary',
        className,
      )}
      {...props}
    />
  )
}
