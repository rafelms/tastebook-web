import { BrandMark } from '@/components/brand/BrandMark'

export function LoadingScreen() {
  return (
    <div role="status" className="flex min-h-dvh flex-col items-center justify-center gap-4">
      <BrandMark className="h-14 w-auto animate-pulse text-brand" />
      <span className="sr-only">Carregando…</span>
    </div>
  )
}
