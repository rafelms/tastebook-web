import { CadastroForm } from '@/features/contas/CadastroForm'
import { SairDaConta } from '@/features/contas/SairDaConta'

export function CadastroPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-[length:min(2.25rem,11vw)] leading-[1.04] font-extrabold tracking-[-0.03em]">Complete seu perfil</h1>
        <p className="text-muted-foreground">É assim que as pessoas vão te achar no Tastebook.</p>
      </div>
      <CadastroForm />
      <SairDaConta />
    </div>
  )
}
