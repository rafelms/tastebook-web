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
        'inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border border-transparent px-4.5 text-[0.9375rem] font-semibold transition-colors duration-200 contrast-more:border-input',
        selected
          ? 'bg-foreground text-background'
          : 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        className,
      )}
      {...props}
    />
  )
}
