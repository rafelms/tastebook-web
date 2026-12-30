import { useMutation } from '@tanstack/react-query'
import { CircleAlert, Eye, EyeOff, MailCheck } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { criarConta, entrar, mensagemDoErroDeLogin } from './authApi'
import { CampoTexto } from '@/components/ui/campo-texto'
import { EntrarComGoogle } from './EntrarComGoogle'
import { emailMaximo, erroDaSenha, erroDoEmail, senhaMaxima, senhaMinima } from './validacao'
import { Spinner } from '@/components/ui/spinner'

type Modo = 'entrar' | 'criar'

const textos = {
  entrar: {
    titulo: 'Bom te ver de novo',
    subtitulo: 'Entre com o Google ou com seu e-mail.',
    botao: 'Entrar',
    enviando: 'Entrando…',
    pergunta: 'Ainda não tem conta?',
    troca: 'Criar conta',
  },
  criar: {
    titulo: 'Crie sua conta',
    subtitulo: 'Leva menos de um minuto. Depois você escolhe seu @usuário.',
    botao: 'Criar conta',
    enviando: 'Criando conta…',
    pergunta: 'Já tem conta?',
    troca: 'Entrar',
  },
} as const

export function EntrarForm() {
  const [modo, setModo] = useState<Modo>('entrar')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [tocados, setTocados] = useState({ email: false, senha: false })
  const [tentouEnviar, setTentouEnviar] = useState(false)
  const [contaCriadaPara, setContaCriadaPara] = useState<string | null>(null)
  const [ultimaTentativa, setUltimaTentativa] = useState<'email' | 'google' | null>(null)
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const senhaRef = useRef<HTMLInputElement>(null)

  const criando = modo === 'criar'
  const texto = textos[modo]
  const erros = { email: erroDoEmail(email), senha: erroDaSenha(senha, criando) }

  const envio = useMutation({
    mutationFn: ({ modo: modoDoEnvio, email: emailDoEnvio, senha: senhaDoEnvio }: { modo: Modo; email: string; senha: string }) =>
      modoDoEnvio === 'criar' ? criarConta(emailDoEnvio, senhaDoEnvio) : entrar(emailDoEnvio, senhaDoEnvio),
    onSuccess: (_resultado, variaveis) => {
      if (variaveis.modo === 'criar') {
        setContaCriadaPara(variaveis.email)
        setSenha('')
      }
    },
  })

  function trocarModo(novo: Modo) {
    setModo(novo)
    setSenha('')
    setMostrarSenha(false)
    setTocados({ email: false, senha: false })
    setTentouEnviar(false)
    setContaCriadaPara(null)
    envio.reset()
    requestAnimationFrame(() => tituloRef.current?.focus())
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setTentouEnviar(true)
    if (erros.email) {
      emailRef.current?.focus()
      return
    }
    if (erros.senha) {
      senhaRef.current?.focus()
      return
    }
    setUltimaTentativa('email')
    envio.mutate({ modo, email: email.trim(), senha })
  }

  if (contaCriadaPara) {
    return (
      <div className="flex flex-col gap-6">
        <h1 ref={tituloRef} tabIndex={-1} className="text-4xl leading-tight font-extrabold tracking-[-0.03em]">
          Confira seu e-mail
        </h1>
        <Alert role="status" variant="success">
          <MailCheck aria-hidden="true" />
          <p className="text-foreground">
            Enviamos um link de confirmação para <strong className="break-all">{contaCriadaPara}</strong>. Abra a mensagem e
            toque no link para ativar sua conta.
          </p>
        </Alert>
        <p className="text-muted-foreground">Não chegou em alguns minutos? Procure na caixa de spam.</p>
        <Button variant="outline" onClick={() => trocarModo('entrar')}>
          Voltar para entrar
        </Button>
      </div>
    )
  }

  const mostrarErro = (campo: 'email' | 'senha') => (tentouEnviar || tocados[campo] ? erros[campo] : undefined)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h1 ref={tituloRef} tabIndex={-1} className="text-[2.125rem] leading-tight font-extrabold tracking-[-0.035em]">
          {texto.titulo}
        </h1>
        <p className="text-muted-foreground">{texto.subtitulo}</p>
      </div>

      <EntrarComGoogle mostrarErro={ultimaTentativa !== 'email'} onTentar={() => setUltimaTentativa('google')} />

      <div className="flex items-center gap-3 text-sm text-muted-foreground" aria-hidden="true">
        <span className="h-px flex-1 bg-input/50" />
        ou com e-mail
        <span className="h-px flex-1 bg-input/50" />
      </div>

      <form noValidate onSubmit={enviar} className="flex flex-col gap-4">
        <CampoTexto
          ref={emailRef}
          rotulo="E-mail"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={emailMaximo}
          value={email}
          onChange={(evento) => setEmail(evento.target.value)}
          onBlur={() => setTocados((atual) => ({ ...atual, email: true }))}
          erro={mostrarErro('email')}
        />
        <CampoTexto
          ref={senhaRef}
          rotulo="Senha"
          type={mostrarSenha ? 'text' : 'password'}
          autoComplete={criando ? 'new-password' : 'current-password'}
          autoCapitalize="none"
          spellCheck={false}
          maxLength={senhaMaxima}
          descricao={criando ? `Pelo menos ${senhaMinima} caracteres.` : undefined}
          value={senha}
          onChange={(evento) => setSenha(evento.target.value)}
          onBlur={() => setTocados((atual) => ({ ...atual, senha: true }))}
          erro={mostrarErro('senha')}
          className="pr-14"
          fim={
            <button
              type="button"
              aria-label="Mostrar senha"
              aria-pressed={mostrarSenha}
              onClick={() => setMostrarSenha((atual) => !atual)}
              className="absolute top-1/2 right-0.5 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-dica transition-colors duration-200 hover:bg-secondary hover:text-foreground aria-pressed:text-foreground"
            >
              {mostrarSenha ? <EyeOff aria-hidden="true" className="size-5" /> : <Eye aria-hidden="true" className="size-5" />}
            </button>
          }
        />

        {envio.isError && ultimaTentativa === 'email' && (
          <Alert role="alert" variant="destructive">
            <CircleAlert aria-hidden="true" />
            <p>{mensagemDoErroDeLogin(envio.error)}</p>
          </Alert>
        )}

        <Button type="submit" size="lg" disabled={envio.isPending}>
          {envio.isPending && <Spinner />}
          {envio.isPending ? texto.enviando : texto.botao}
        </Button>
      </form>

      <p className="flex flex-wrap items-center justify-center gap-1 text-center text-muted-foreground">
        {texto.pergunta}
        <button
          type="button"
          onClick={() => trocarModo(criando ? 'entrar' : 'criar')}
          className="min-h-11 cursor-pointer rounded-full px-2 font-semibold text-brand-text underline underline-offset-4"
        >
          {texto.troca}
        </button>
      </p>

      <p className="text-center">
        <Link to="/fontes" className="inline-flex min-h-11 items-center rounded-full px-2 text-sm font-semibold text-muted-foreground underline underline-offset-4">
          Fontes dos dados
        </Link>
      </p>
    </div>
  )
}
