import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full text-base font-semibold whitespace-nowrap transition-[background-color,color,box-shadow,opacity] duration-200 disabled:pointer-events-none disabled:opacity-50 aria-disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-5 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80',
        secondary: 'bg-secondary text-secondary-foreground aria-disabled:text-muted-foreground hover:bg-secondary/80 active:bg-secondary/70',
        outline: 'border border-input bg-card aria-disabled:text-muted-foreground hover:bg-secondary active:bg-secondary/80',
        ghost: 'aria-disabled:text-muted-foreground hover:bg-secondary active:bg-secondary/80',
        nav: 'bg-nav text-nav-foreground hover:bg-nav/90 active:bg-nav/80',
      },
      size: {
        default: 'h-12 px-6',
        sm: 'h-11 px-4 text-sm',
        lg: 'h-14 px-8 text-lg',
        icon: 'size-12',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

type ButtonProps = ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Component = asChild ? Slot : 'button'
  return <Component data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />
}
