import { Slot } from '@radix-ui/react-slot'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

type CardProps = ComponentProps<'div'> & { asChild?: boolean }

export function Card({ className, asChild = false, ...props }: CardProps) {
  const Component = asChild ? Slot : 'div'
  return (
    <Component
      data-slot="card"
      className={cn('overflow-hidden rounded-2xl border border-transparent bg-card text-card-foreground contrast-more:border-input', className)}
      {...props}
    />
  )
}
