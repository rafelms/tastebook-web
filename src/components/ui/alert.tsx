import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

const alertVariants = cva('flex items-start gap-3 rounded-2xl border px-4 py-3 text-base [&_svg]:mt-0.5 [&_svg]:size-5 [&_svg]:shrink-0', {
  variants: {
    variant: {
      default: 'border-border bg-card text-card-foreground',
      destructive: 'border-destructive bg-card text-destructive',
      success: 'border-sage-text bg-card text-sage-text',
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
