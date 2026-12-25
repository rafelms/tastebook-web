import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

const alertVariants = cva('flex items-start gap-3 rounded-2xl border px-4 py-3 text-base [&_svg]:mt-0.5 [&_svg]:size-5 [&_svg]:shrink-0', {
  variants: {
    variant: {
      default: 'border-border bg-card text-card-foreground',
      destructive: 'border-destructive bg-card text-destructive',
      success: 'border-oliva bg-card text-oliva',
      flutuante: 'vidro vidro-denso min-h-12 items-center gap-[min(0.5rem,2.5vw)] border-sage contrast-more:border-foreground px-[min(0.75rem,2.5vw)] py-1 text-sm leading-5 [&_svg]:mt-0 [&_svg]:text-sage',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
})

type AlertProps = ComponentProps<'div'> & VariantProps<typeof alertVariants>

export function Alert({ className, variant, ...props }: AlertProps) {
  return <div data-slot="alert" className={cn(alertVariants({ variant }), className)} {...props} />
}
