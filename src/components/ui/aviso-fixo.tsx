import { CircleCheck } from 'lucide-react'
import { Alert } from '@/components/ui/alert'

export function AvisoFixo({ texto, chave }: { texto?: string; chave?: number }) {
  return (
    <div role="status" aria-label="Aviso" className="sticky top-[max(0.5rem,env(safe-area-inset-top))] z-20 empty:absolute">
      {texto && (
        <Alert key={chave} data-aviso-fixo variant="success">
          <CircleCheck aria-hidden="true" />
          <p>{texto}</p>
        </Alert>
      )}
    </div>
  )
}
