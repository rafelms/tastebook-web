export type PratoAvaliado = {
  nome: string
  nota: number
}

export type FeedPost = {
  id: string
  autor: string
  restaurante: string
  bairro: string
  quando: string
  nota: number
  pratos: PratoAvaliado[]
  comentario: string
  curtidas: number
  capa: 'brasa' | 'mostarda' | 'salvia'
}

export type FiltroFeed = 'todos' | 'amigos' | 'perto' | 'melhores'
