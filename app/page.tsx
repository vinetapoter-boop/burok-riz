'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Plus, Minus } from 'lucide-react'
import { supabase, type Mouvement } from '@/lib/supabase'
import { useCoop } from '@/lib/useCoop'
import { kg, fcfa, jour } from '@/lib/format'

const carte = 'rounded-xl border-2 border-d bg-white p-3 md:rounded-2xl md:p-4'

export default function Accueil() {
  const { coops, loading, error } = useCoop()
  const [recent, setRecent] = useState<Mouvement[]>([])

  useEffect(() => {
    supabase
      .from('stocks')
      .select('id,type,quantite_kg,description,photo_url,created_at,membres(nom_complet)')
      .order('created_at', { ascending: false })
      .limit(5)
      .then(({ data }) => setRecent((data ?? []) as unknown as Mouvement[]))
  }, [])

  if (error) return <p className="p-3 font-semibold text-red-600 md:p-4">Erreur Supabase : {error}</p>
  if (loading) return <p className="p-3 text-stone-500 md:p-4">Chargement…</p>

  const nbFournisseurs = coops.reduce((a, c) => a + c.nb_membres, 0)
  const stockKg = coops.reduce((a, c) => a + c.stock_kg, 0)
  const aPayer = coops.reduce((a, c) => a + Number(c.total_a_payer), 0)

  return (
    <main className="space-y-3 p-3 md:space-y-5 md:p-4">
      <p className="text-sm font-semibold text-stone-700 md:text-base">
        Gestion des {nbFournisseurs} fournisseurs et du stock Riz Emanay
      </p>

      <section className="grid grid-cols-2 gap-3">
        <div className={carte}>
          <div className="text-xs font-semibold text-stone-500 md:text-sm">Total Fournisseurs</div>
          <div className="mt-1 text-xl font-extrabold text-g md:text-3xl">{nbFournisseurs}</div>
          <div className="text-xs font-semibold text-stone-600 md:text-base">fournisseurs</div>
        </div>
        <div className={carte}>
          <div className="text-xs font-semibold text-stone-500 md:text-sm">Total Stock Kg Emanay</div>
          <div className="mt-1 text-xl font-extrabold text-g md:text-3xl">{kg(stockKg)}</div>
          <div className="text-xs font-semibold text-stone-600 md:text-base">kg</div>
        </div>
        <div className={`${carte} col-span-2`}>
          <div className="text-xs font-semibold text-stone-500 md:text-sm">Total à Payer</div>
          <div className="mt-1 text-xl font-extrabold text-red-600 md:text-3xl">{fcfa(aPayer)}</div>
          <div className="text-xs font-semibold text-stone-600 md:text-base">FCFA</div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <Link href="/stock?type=entree" className="flex flex-col items-center gap-1 rounded-xl bg-g py-4 text-lg font-extrabold text-white shadow active:scale-95 md:rounded-2xl md:py-7 md:text-2xl">
          <Plus className="h-6 w-6 md:h-9 md:w-9" strokeWidth={3} />Entrée
        </Link>
        <Link href="/stock?type=sortie" className="flex flex-col items-center gap-1 rounded-xl bg-g py-4 text-lg font-extrabold text-white shadow active:scale-95 md:rounded-2xl md:py-7 md:text-2xl">
          <Minus className="h-6 w-6 md:h-9 md:w-9" strokeWidth={3} />Sortie
        </Link>
      </section>

      <section>
        <h2 className="mb-2 text-base font-extrabold md:text-lg">Activité récente</h2>
        <ul className="space-y-2">
          {recent.map((s) => (
            <li key={s.id} className="flex items-center gap-3 rounded-xl border border-stone-200 bg-white px-3 py-2 md:px-4 md:py-3">
              <span className={`h-3 w-3 shrink-0 rounded-full ${s.type === 'entrée' ? 'bg-g' : 'bg-red-500'}`} />
              <div className="min-w-0 flex-1">
                <div className="break-words text-sm font-bold md:text-base">
                  {s.type === 'entrée' ? 'Entrée' : 'Sortie'} {kg(s.quantite_kg)}kg - {s.membres?.nom_complet ?? s.description}
                </div>
                <div className="text-xs text-stone-500">{jour(s.created_at)}</div>
              </div>
            </li>
          ))}
          {recent.length === 0 && <li className="text-sm text-stone-500">Aucun mouvement. Appuyez sur Entrée pour commencer.</li>}
        </ul>
      </section>
    </main>
  )
}