import { LoaderCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import { useAtraso } from '@/lib/useAtraso'
import { cn } from '@/lib/utils'

export const atrasoDoSpinner = 300

export function Spinner({ antes, className }: { antes?: ReactNode; className?: string }) {
  const passou = useAtraso(atrasoDoSpinner)

  if (!passou && antes) {
    return antes
  }
  return <LoaderCircle data-slot="spinner" aria-hidden="true" className={cn('animate-spin motion-reduce:animate-none', !passou && 'invisible', className)} />
}
