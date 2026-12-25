import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex max-w-full shrink-0 cursor-pointer items-center justify-center gap-[min(0.5rem,2.5vw)] rounded-full text-center text-base font-semibold wrap-anywhere transition-[background-color,color,box-shadow,opacity] duration-200 disabled:pointer-events-none disabled:opacity-50 aria-disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-[min(1.25rem,6.25vw)] [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80',
        secondary: 'bg-secondary text-secondary-foreground aria-disabled:text-muted-foreground hover:bg-secondary/80 active:bg-secondary/70',
        outline: 'border border-input bg-card aria-disabled:text-muted-foreground hover:bg-secondary active:bg-secondary/80',
        ghost: 'aria-disabled:text-muted-foreground hover:bg-secondary active:bg-secondary/80',
        solido: 'bg-solido text-solido-texto hover:bg-solido/90 active:bg-solido/80',
        contornoNoTopo: 'border-[1.5px] border-current hover:bg-current/10 active:bg-current/20',
        topo: 'bg-topo-texto text-topo hover:bg-topo-texto/90 active:bg-topo-texto/80',
        ghostNoTopo: 'hover:bg-current/10 active:bg-current/20',
        livre: '',
      },
      size: {
        default: 'min-h-12 px-[min(1.5rem,7.5vw)] py-2',
        sm: 'min-h-11 px-[min(1rem,5vw)] py-1.5 text-sm',
        lg: 'min-h-14 px-[min(2rem,6.25vw)] py-2 text-lg',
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
