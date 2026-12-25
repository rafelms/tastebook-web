import type { ComponentProps } from 'react'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export function ListaAgrupada({ className, ...props }: ComponentProps<'ul'>) {
  return (
    <Card asChild className={cn('divide-y divide-border overflow-visible', className)}>
      <ul {...props} />
    </Card>
  )
}
