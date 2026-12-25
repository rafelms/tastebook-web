import { cn } from '@/lib/utils'

export function Pontilhado({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      data-slot="pontilhado"
      className={cn(
        'mb-1.5 h-[3px] min-w-[min(1.5rem,6.25vw)] flex-1 self-end bg-[radial-gradient(circle,var(--input)_1.1px,transparent_1.4px)] bg-size-[7px_3px] bg-repeat-x',
        className,
      )}
    />
  )
}
