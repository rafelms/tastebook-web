import type { FeedPost } from '@/features/feed/types'

export const feedPostsMock: FeedPost[] = [
  {
    id: 'mock-1',
    autor: 'Ana Ribeiro',
    restaurante: 'Cantina da Orla',
    bairro: 'Praia da Graciosa',
    quando: 'há 2 h',
    nota: 5,
    pratos: [
      { nome: 'Tucunaré na brasa', nota: 9.5 },
      { nome: 'Pirão de peixe', nota: 8.5 },
    ],
    comentario: 'Pôr do sol na orla e o melhor tucunaré que já comi. Volto semana que vem.',
    curtidas: 24,
    capa: 'brasa',
  },
  {
    id: 'mock-2',
    autor: 'Léo Martins',
    restaurante: 'Sushi Jalapão',
    bairro: 'Plano Diretor Sul',
    quando: 'ontem',
    nota: 4,
    pratos: [
      { nome: 'Combinado da casa', nota: 8 },
      { nome: 'Temaki de salmão', nota: 9 },
    ],
    comentario: 'Peixe fresco e atendimento rápido. O temaki vale a visita.',
    curtidas: 11,
    capa: 'salvia',
  },
  {
    id: 'mock-3',
    autor: 'Bia Costa',
    restaurante: 'Empório do Cerrado',
    bairro: 'Plano Diretor Norte',
    quando: 'há 3 dias',
    nota: 4,
    pratos: [{ nome: 'Arroz com pequi', nota: 9 }],
    comentario: 'Comida de vó com ingrediente do cerrado. Peça o doce de buriti.',
    curtidas: 7,
    capa: 'mostarda',
  },
]
