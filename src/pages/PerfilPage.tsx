import { Link } from 'react-router'
import { EsqueletoDoSeletorDeTema, SeletorDeTema } from '@/components/layout/SeletorDeTema'
import { AcessoDaEquipe } from '@/features/contas/AcessoDaEquipe'
import { MeuPerfil } from '@/features/contas/MeuPerfil'
import { PerfilSkeleton } from '@/features/contas/PerfilSkeleton'
import { useMeuPerfil } from '@/features/contas/hooks'

export function PerfilPage() {
  const { data } = useMeuPerfil()
  return (
    <div className="flex flex-col gap-6">
      {data ? <MeuPerfil perfil={data} /> : <PerfilSkeleton comAcoes />}
      <div className="mx-auto flex w-full max-w-[40rem] flex-col gap-6">
        {data ? (
          <>
            {data.admin === true && <AcessoDaEquipe />}
            <SeletorDeTema />
          </>
        ) : (
          <EsqueletoDoSeletorDeTema />
        )}
        <Link to="/fontes" className="mx-auto inline-flex min-h-11 items-center rounded-full px-2 text-sm font-semibold text-muted-foreground underline underline-offset-4">
          Fontes dos dados
        </Link>
      </div>
    </div>
  )
}
