'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Plus, Minus } from 'lucide-react'
import { supabase, type Mouvement } from '@/lib/supabase'
import { useCoop } from '@/lib/useCoop'
import { kg, jour } from '@/lib/format'

export default function Accueil() {
  const { coops, coop, coopId, setCoopId, loading, error } = useCoop()
  const [recent, setRecent] = useState<Mouvement[]>([])

  useEffect(() => {
    if (!coopId) return
    supabase
      .from('stocks')
      .select('id,type,quantite_kg,description,photo_url,created_at,membres(nom_complet)')
      .eq('cooperative_id', coopId)
      .order('created_at', { ascending: false })
      .limit(5)
      .then(({ data }) => setRecent((data ?? []) as unknown as Mouvement[]))
  }, [coopId])

  if (error) return <p className="p-4 font-semibold text-red-600">Erreur Supabase : {error}</p>
  if (loading || !coop) return <p className="p-4 text-stone-500">Chargement…</p>

  return (
    <main className="space-y-5 p-4">
      <section>
        <label htmlFor="coop" className="text-sm font-semibold text-stone-600">Ma coopérative</label>
        <select
          id="coop"
          value={coopId}
          onChange={(e) => setCoopId(e.target.value)}
          className="mt-1 w-full rounded-xl border-2 border-d bg-white px-3 py-3 text-lg font-bold"
        >
          {coops.map((c) => (
            <option key={c.id} value={c.id}>{c.nom_cooperative} - {c.village}</option>
          ))}
        </select>
        <p className="mt-2 font-semibold text-stone-700">
          {coop.nom_cooperative} - {coop.village} - {coop.nb_membres} membres
        </p>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border-2 border-d bg-white p-4">
          <div className="text-sm font-semibold text-stone-500">Stock total</div>
          <div className="mt-1 text-3xl font-extrabold text-g">
            {(coop.stock_kg / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })}
          </div>
          <div className="font-semibold text-stone-600">Tonnes</div>
        </div>
        <div className="rounded-2xl border-2 border-d bg-white p-4">
          <div className="text-sm font-semibold text-stone-500">Membres</div>
          <div className="mt-1 text-3xl font-extrabold text-g">{coop.nb_membres}</div>
          <div className="font-semibold text-stone-600">agriculteurs</div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <Link href="/stock?type=entree" className="flex flex-col items-center gap-1 rounded-2xl bg-g py-7 text-2xl font-extrabold text-white shadow active:scale-95">
          <Plus size={36} strokeWidth={3} />Entrée
        </Link>
        <Link href="/stock?type=sortie" className="flex flex-col items-center gap-1 rounded-2xl bg-g py-7 text-2xl font-extrabold text-white shadow active:scale-95">
          <Minus size={36} strokeWidth={3} />Sortie
        </Link>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-extrabold">Activité récente</h2>
        <ul className="space-y-2">
          {recent.map((s) => (
            <li key={s.id} className="flex items-center gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3">
              <span className={`h-3 w-3 shrink-0 rounded-full ${s.type === 'entrée' ? 'bg-g' : 'bg-red-500'}`} />
              <div className="min-w-0 flex-1">
                <div className="font-bold">
                  {s.type === 'entrée' ? 'Entrée' : 'Sortie'} {kg(s.quantite_kg)}kg - {s.membres?.nom_complet ?? s.description}
                </div>
                <div className="truncate text-xs text-stone-500">{jour(s.created_at)}</div>
              </div>
            </li>
          ))}
          {recent.length === 0 && <li className="text-stone-500">Aucun mouvement. Appuyez sur Entrée pour commencer.</li>}
        </ul>
      </section>
    </main>
  )
}