'use client'
import { useCallback, useEffect, useState } from 'react'
import { Phone, Plus, Search, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useCoop } from '@/lib/useCoop'
import { fcfa, initiales } from '@/lib/format'

type Membre = {
  id: string
  nom_complet: string
  village: string | null
  telephone: string | null
  surface_ha: number
  dette_fcfa: number
}

const champ = 'w-full rounded-xl border-2 border-stone-300 bg-white px-4 py-3 text-lg outline-none focus:border-g'

export default function Membres() {
  const { coop, coopId, refresh } = useCoop()
  const [liste, setListe] = useState<Membre[]>([])
  const [q, setQ] = useState('')
  const [ouvert, setOuvert] = useState(false)
  const [f, setF] = useState({ nom_complet: '', village: '', telephone: '', surface_ha: '' })
  const [busy, setBusy] = useState(false)
  const [erreur, setErreur] = useState('')

  const charger = useCallback(async () => {
    if (!coopId) return
    const { data } = await supabase
      .from('membres')
      .select('id,nom_complet,village,telephone,surface_ha,dette_fcfa')
      .eq('cooperative_id', coopId)
      .order('nom_complet')
    setListe((data ?? []) as Membre[])
  }, [coopId])

  useEffect(() => {
    charger()
  }, [charger])

  const ajouter = async () => {
    if (!f.nom_complet.trim() || !coopId) return
    setBusy(true)
    setErreur('')
    const { error } = await supabase.from('membres').insert({
      cooperative_id: coopId,
      nom_complet: f.nom_complet.trim(),
      village: f.village.trim() || null,
      telephone: f.telephone.trim() || null,
      surface_ha: parseFloat(f.surface_ha.replace(',', '.')) || 0,
    })
    setBusy(false)
    if (error) return setErreur(error.message)
    setF({ nom_complet: '', village: '', telephone: '', surface_ha: '' })
    setOuvert(false)
    charger()
    refresh()
  }

  const filtre = liste.filter((m) => `${m.nom_complet} ${m.village ?? ''}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <main className="space-y-4 p-4">
      <h1 className="text-xl font-extrabold">Membres · {coop?.village ?? '…'}</h1>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un membre..." className={`${champ} pl-12`} aria-label="Rechercher un membre" />
      </div>

      <ul className="space-y-3">
        {filtre.map((m) => (
          <li key={m.id} className="rounded-2xl border-2 border-d bg-white p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-g text-xl font-extrabold text-white">
                {initiales(m.nom_complet)}
              </div>
              <div className="min-w-0">
                <div className="text-lg font-extrabold leading-tight">{m.nom_complet}</div>
                <div className="text-stone-600">{m.village}</div>
                <div className="text-sm text-stone-600">{m.telephone}</div>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="text-sm">
                <div className="font-bold">{String(m.surface_ha).replace('.', ',')} ha</div>
                <div className={m.dette_fcfa > 0 ? 'font-bold text-red-600' : 'text-stone-500'}>
                  Dette {fcfa(m.dette_fcfa)} FCFA
                </div>
              </div>
              {m.telephone && (
                <a href={`tel:${m.telephone.replace(/\s/g, '')}`} className="flex items-center gap-2 rounded-xl bg-g px-5 py-3 font-extrabold text-white active:scale-95">
                  <Phone size={20} />Appeler
                </a>
              )}
            </div>
          </li>
        ))}
        {filtre.length === 0 && <li className="text-stone-500">Aucun membre trouvé. Vérifiez l’orthographe ou ajoutez-le.</li>}
      </ul>

      <button onClick={() => setOuvert(true)} className="fixed bottom-24 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full bg-g px-7 py-4 text-lg font-extrabold text-white shadow-xl active:scale-95">
        <Plus strokeWidth={3} />Ajouter un membre
      </button>

      {ouvert && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50" onClick={() => setOuvert(false)}>
          <div className="w-full max-w-md space-y-3 rounded-t-3xl bg-b p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold">Nouveau membre</h2>
              <button onClick={() => setOuvert(false)} aria-label="Fermer"><X /></button>
            </div>
            <input className={champ} placeholder="Nom complet" value={f.nom_complet} onChange={(e) => setF({ ...f, nom_complet: e.target.value })} />
            <input className={champ} placeholder="Village" value={f.village} onChange={(e) => setF({ ...f, village: e.target.value })} />
            <input className={champ} placeholder="Téléphone (+221...)" inputMode="tel" value={f.telephone} onChange={(e) => setF({ ...f, telephone: e.target.value })} />
            <input className={champ} placeholder="Surface (ha)" inputMode="decimal" value={f.surface_ha} onChange={(e) => setF({ ...f, surface_ha: e.target.value })} />
            {erreur && <p className="font-semibold text-red-600">{erreur}</p>}
            <button onClick={ajouter} disabled={busy || !f.nom_complet.trim()} className="w-full rounded-2xl bg-g py-4 text-xl font-extrabold text-white disabled:opacity-40">
              {busy ? 'Enregistrement…' : 'Ajouter le membre'}
            </button>
          </div>
        </div>
      )}
    </main>
  )
}