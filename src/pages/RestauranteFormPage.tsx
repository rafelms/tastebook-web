import { Navigate, useLocation, useNavigate, useParams } from 'react-router'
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
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold tracking-tight">{titulo}</h1>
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
  )
}

export function NovoRestaurantePage() {
  return <Formulario titulo="Novo restaurante" />
}

export function EditarRestaurantePage() {
  const { id } = useParams()
  const restaurante = useRestauranteDaLista(id)
  return restaurante ? <Formulario key={id} titulo="Editar restaurante" restaurante={restaurante} /> : <Navigate to={lista} replace />
}
