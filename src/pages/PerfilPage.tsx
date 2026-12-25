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
      </div>
    </div>
  )
}
