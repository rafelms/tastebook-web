import { useMutation } from '@tanstack/react-query'
import { CircleAlert } from 'lucide-react'
import { useEffect } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { GoogleLogo } from '@/components/brand/GoogleLogo'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { entrarComGoogle, mensagemDoErroDeLogin } from './authApi'
import { destinoSeguro, esquecerDestino, guardarDestino } from './destino'
import { Spinner } from '@/components/ui/spinner'

function mensagemDoRetorno(erro: string | null, semSessao: boolean) {
  if (!erro && !semSessao) {
    return null
  }
  if (erro === 'access_denied') {
    return 'O login com o Google foi cancelado. Tente de novo quando quiser.'
  }
  return 'Não foi possível entrar com o Google. Tente de novo.'
}

type EntrarComGoogleProps = {
  mostrarErro: boolean
  onTentar: () => void
}

export function EntrarComGoogle({ mostrarErro, onTentar }: EntrarComGoogleProps) {
  const location = useLocation()
  const [parametros] = useSearchParams()
  const erroDoRetorno = mensagemDoRetorno(parametros.get('error'), parametros.has('code'))
  const destinoPedido = destinoSeguro(location.state, '')
  const manterGuardado = !destinoPedido && erroDoRetorno !== null

  useEffect(() => {
    if (!destinoPedido && !manterGuardado) {
      esquecerDestino()
    }
  }, [destinoPedido, manterGuardado])

  const envio = useMutation({
    mutationFn: () => {
      if (!manterGuardado) {
        guardarDestino(destinoPedido || '/')
      }
      return entrarComGoogle()
    },
  })
  const carregando = envio.isPending || envio.isSuccess
  const erro = envio.isError ? mensagemDoErroDeLogin(envio.error) : erroDoRetorno

  return (
    <div className="flex flex-col gap-3">
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="px-[min(0.5rem,2.5vw)]"
        disabled={carregando}
        onClick={() => {
          onTentar()
          envio.mutate()
        }}
      >
        {carregando ? <Spinner antes={<GoogleLogo className="size-5" />} /> : <GoogleLogo className="size-5" />}
        {carregando ? 'Abrindo o Google…' : 'Continuar com Google'}
      </Button>
      {mostrarErro && erro && (
        <Alert role="alert" variant="destructive">
          <CircleAlert aria-hidden="true" />
          <p>{erro}</p>
        </Alert>
      )}
    </div>
  )
}
