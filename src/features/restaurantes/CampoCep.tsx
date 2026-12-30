import { useLayoutEffect, useState, type ChangeEvent, type ClipboardEvent, type ComponentProps, type KeyboardEvent } from 'react'
import { CampoTexto } from '@/components/ui/campo-texto'
import { cepDoTexto, digitosDoCep, formatarCep, posicaoDoCursor } from '@/lib/cep'

type CampoCepProps = Omit<ComponentProps<typeof CampoTexto>, 'value' | 'onChange' | 'onKeyDown' | 'onPaste' | 'inputMode' | 'autoComplete'> & {
  valor: string
  onValor: (cep: string) => void
}

type Cursor = { alvo: HTMLInputElement; posicao: number }

export function CampoCep({ valor, onValor, ...props }: CampoCepProps) {
  const [cursor, setCursor] = useState<Cursor | null>(null)

  useLayoutEffect(() => {
    if (cursor) {
      cursor.alvo.setSelectionRange(cursor.posicao, cursor.posicao)
    }
  }, [cursor])

  function aplicar(alvo: HTMLInputElement, bruto: string, posicaoBruta: number) {
    const formatado = formatarCep(bruto)
    setCursor({ alvo, posicao: posicaoDoCursor(bruto, posicaoBruta, formatado) })
    onValor(formatado)
  }

  function mudar(evento: ChangeEvent<HTMLInputElement>) {
    const alvo = evento.target
    aplicar(alvo, alvo.value, alvo.selectionStart ?? alvo.value.length)
  }

  function colar(evento: ClipboardEvent<HTMLInputElement>) {
    const cep = cepDoTexto(evento.clipboardData.getData('text'))
    if (!cep) {
      return
    }
    evento.preventDefault()
    const alvo = evento.currentTarget
    const formatado = formatarCep(cep)
    aplicar(alvo, formatado, formatado.length)
  }

  function apagar(evento: KeyboardEvent<HTMLInputElement>) {
    const alvo = evento.currentTarget
    const posicao = alvo.selectionStart ?? 0
    if (evento.key !== 'Delete' || alvo.selectionStart !== alvo.selectionEnd || alvo.value.charAt(posicao) !== '-') {
      return
    }
    evento.preventDefault()
    const digitos = digitosDoCep(alvo.value)
    const antes = digitosDoCep(alvo.value.slice(0, posicao)).length
    aplicar(alvo, digitos.slice(0, antes) + digitos.slice(antes + 1), antes)
  }

  return <CampoTexto {...props} inputMode="numeric" autoComplete="off" value={valor} onChange={mudar} onKeyDown={apagar} onPaste={colar} />
}
