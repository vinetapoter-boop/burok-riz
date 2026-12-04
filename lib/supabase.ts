import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export type Coop = {
  id: string
  nom_cooperative: string
  village: string | null
  president: string | null
  telephone: string | null
  statut_paiement: 'payé' | 'en retard'
  revenus_fcfa: number
  nb_membres: number
  stock_kg: number
}

export type Mouvement = {
  id: string
  type: 'entrée' | 'sortie'
  quantite_kg: number
  description: string | null
  photo_url: string | null
  created_at: string
  membres: { nom_complet: string } | null
}