import { Navigate, useLocation, useNavigate, useParams } from 'react-router'
import { TopoColorido } from '@/components/layout/TopoColorido'
import type { Restaurante } from '@/features/restaurantes/api'
import { FormRestaurante } from '@/features/restaurantes/FormRestaurante'
import { useRestauranteDaLista } from '@/features/restaurantes/hooks'
import { useEquipe } from './useEquipe'

const lista = '/equipe/restaurantes'

function filtrosDeOrigem(estado: unknown) {
  const valor = typeof estado === 'object' && estado !== null && 'voltarPara' in estado ? estado.voltarPara : undefined
  return typeof valor === 'string' && valor.startsWith('?') ? valor : ''
}

function Formulario({ titulo, restaurante }: { titulo: string; restaurante?: Restaurante }) {
  const { avisar, onSemPermissao } = useEquipe()
  const navigate = useNavigate()
  const location = useLocation()
  const voltar = () => void navigate(`${lista}${filtrosDeOrigem(location.state)}`)

  return (
    <div className="flex flex-col">
      <TopoColorido>
        <h1 className="mx-auto w-full max-w-[40rem] text-[length:min(2.375rem,11vw)] leading-[1.02] font-extrabold tracking-[-0.035em] wrap-anywhere lg:pt-4 lg:text-[length:min(3.25rem,calc((100vw-21rem)/7))]">
          {titulo}
        </h1>
      </TopoColorido>
      <div className="mx-auto w-full max-w-[40rem] pt-7">
        <FormRestaurante
          restaurante={restaurante}
          onSalvo={() => {
            avisar(restaurante ? 'Alterações salvas.' : 'Restaurante cadastrado.')
            voltar()
          }}
          onSemMudanca={voltar}
          onCancelar={voltar}
          onSemPermissao={onSemPermissao}
        />
      </div>
    </div>
  )
}

export function NovoRestaurantePage() {
  return <Formulario titulo="Novo restaurante" />
}

export function EditarRestaurantePage() {
  const { id } = useParams()
  const restaurante = useRestauranteDaLista(id)
  if (restaurante) {
    return <Formulario key={id} titulo="Editar restaurante" restaurante={restaurante} />
  }
  return (
    <>
      <Navigate to={lista} replace />
      <TopoColorido>
        <div aria-hidden="true" className="topo-equipe" />
      </TopoColorido>
    </>
  )
}
