import { Bookmark, Heart, UtensilsCrossed } from 'lucide-react'
import { useState } from 'react'
import { Avatar } from '@/components/ui/avatar'
import { Card } from '@/components/ui/card'
import { Stars } from '@/components/ui/stars'
import { formatNota } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { FeedPost } from './types'

const capas: Record<FeedPost['capa'], string> = {
  brasa: 'from-brand to-mustard',
  mostarda: 'from-mustard to-accent',
  salvia: 'from-sage to-mustard',
}

type FeedPostCardProps = {
  post: FeedPost
}

export function FeedPostCard({ post }: FeedPostCardProps) {
  const [curtido, setCurtido] = useState(false)
  const [salvo, setSalvo] = useState(false)
  const curtidas = post.curtidas + (curtido ? 1 : 0)

  return (
    <Card asChild>
      <article aria-labelledby={`${post.id}-titulo`}>
      <header className="flex items-center gap-3 p-4">
        <Avatar nome={post.autor} />
        <div className="min-w-0 flex-1">
          <h2 id={`${post.id}-titulo`} className="text-base leading-snug">
            <span className="font-semibold">{post.autor}</span>{' '}
            <span className="text-muted-foreground">comeu em</span>{' '}
            <span className="font-semibold">{post.restaurante}</span>
          </h2>
          <p className="text-sm text-muted-foreground">
            {post.bairro} · {post.quando}
          </p>
        </div>
      </header>

      <div className={cn('mx-4 flex aspect-[16/10] items-center justify-center rounded-xl bg-linear-to-br', capas[post.capa])}>
        <UtensilsCrossed aria-hidden="true" className="size-12 text-ink/40" />
      </div>

      <div className="flex flex-col gap-3 p-4">
        <Stars nota={post.nota} />
        <ul aria-label="Pratos avaliados" className="flex flex-wrap gap-2">
          {post.pratos.map((prato) => (
            <li key={prato.nome} className="rounded-full bg-secondary px-3 py-1.5 text-sm">
              {prato.nome} <span className="font-bold text-sage-text">{formatNota(prato.nota)}</span>
            </li>
          ))}
        </ul>
        <p className="text-base leading-relaxed">{post.comentario}</p>
      </div>

      <footer className="flex items-center gap-1 border-t border-border px-2 py-1">
        <button
          type="button"
          aria-pressed={curtido}
          onClick={() => setCurtido((atual) => !atual)}
          className="flex h-11 cursor-pointer items-center gap-2 rounded-full px-3 font-semibold hover:bg-secondary"
        >
          <Heart aria-hidden="true" className={cn('size-5', curtido && 'fill-primary text-primary')} />
          <span className="sr-only">Curtir,</span>
          {curtidas}
        </button>
        <button
          type="button"
          aria-pressed={salvo}
          onClick={() => setSalvo((atual) => !atual)}
          className="ml-auto flex h-11 cursor-pointer items-center gap-2 rounded-full px-3 font-semibold hover:bg-secondary"
        >
          <Bookmark aria-hidden="true" className={cn('size-5', salvo && 'fill-mustard text-mustard')} />
          Quero ir
        </button>
      </footer>
      </article>
    </Card>
  )
}
