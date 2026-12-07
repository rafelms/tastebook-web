import { CadastroForm } from '@/features/contas/CadastroForm'
import { SairDaConta } from '@/features/contas/SairDaConta'

export function CadastroPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl leading-tight font-bold tracking-tight">
          Complete seu <em className="font-bold text-brand-text">perfil</em>
        </h1>
        <p className="text-muted-foreground">É assim que as pessoas vão te achar no Tastebook.</p>
      </div>
      <CadastroForm />
      <SairDaConta />
    </div>
  )
}
