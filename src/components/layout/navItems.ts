import { House, Map, Plus, Trophy, UserRound, type LucideIcon } from 'lucide-react'

export type NavItem = {
  to: string
  label: string
  icon: LucideIcon
  destaque?: boolean
}

export const navItems: NavItem[] = [
  { to: '/', label: 'Início', icon: House },
  { to: '/mapa', label: 'Mapa', icon: Map },
  { to: '/nova-visita', label: 'Nova visita', icon: Plus, destaque: true },
  { to: '/ranking', label: 'Ranking', icon: Trophy },
  { to: '/perfil', label: 'Perfil', icon: UserRound },
]
