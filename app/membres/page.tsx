'use client'
import { useCallback, useEffect, useState } from 'react'
import { Phone, Plus, Search, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useCoop } from '@/lib/useCoop'
import { fcfa, kg } from '@/lib/format'

type Statut = 'payé' | 'en attente' | 'non payé'

type Fournisseur = {
  id: string
  nom_complet: string
  village: string | null
  telephone: string | null
  surface_ha: number
  kg_livre: number
  statut_paiement: Statut
  montant_du_fcfa: number
}

const STATUTS: Record<Statut, { label: string; classe: string }> = {
  'payé': { label: 'Payé', classe: 'bg-g text-white' },
  'en attente': { label: 'En attente', classe: 'bg-d text-stone-900' },
  'non payé': { label: 'Non payé', classe: 'bg-red-600 text-white' },
}

const champ = 'w-full rounded-lg border-2 border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-g md:rounded-xl md:px-4 md:py-3 md:text-lg'

const vide = { nom: '', zone: '', telephone: '', surface: '', kg: '', statut: 'non payé' as Statut, montant: '' }

export default function Fournisseurs() {
  const { coops, refresh } = useCoop()
  const [liste, setListe] = useState<Fournisseur[]>([])
  const [q, setQ] = useState('')
  const [ouvert, setOuvert] = useState(false)
  const [f, setF] = useState(vide)
  const [busy, setBusy] = useState(false)
  const [erreur, setErreur] = useState('')

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('membres')
      .select('id,nom_complet,village,telephone,surface_ha,kg_livre,statut_paiement,montant_du_fcfa')
      .order('nom_complet')
    setListe((data ?? []) as Fournisseur[])
  }, [])

  useEffect(() => {
    charger()
  }, [charger])

  const zone = coops.find((c) => c.id === (f.zone || coops[0]?.id))

  const ajouter = async () => {
    if (!f.nom.trim() || !zone) return
    setBusy(true)
    setErreur('')
    const { error } = await supabase.from('membres').insert({
      cooperative_id: zone.id,
      nom_complet: f.nom.trim(),
      village: zone.village,
      telephone: f.telephone.trim() || null,
      surface_ha: parseFloat(f.surface.replace(',', '.')) || 0,
      kg_livre: parseInt(f.kg) || 0,
      statut_paiement: f.statut,
      montant_du_fcfa: parseInt(f.montant) || 0,
    })
    setBusy(false)
    if (error) return setErreur(error.message)
    setF(vide)
    setOuvert(false)
    charger()
    refresh()
  }

  const filtre = liste.filter((m) => `${m.nom_complet} ${m.village ?? ''}`.toLowerCase().includes(q.toLowerCase()))
  const totalKg = liste.reduce((a, m) => a + m.kg_livre, 0)

  return (
    <main className="space-y-3 p-3 md:space-y-4 md:p-4">
      <div>
        <h1 className="text-base font-extrabold md:text-xl">Fournisseurs - Coopératives &amp; Cultivateurs</h1>
        <p className="text-xs text-stone-600 md:text-sm">{liste.length} fournisseurs · {kg(totalKg)} kg livrés</p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400 md:h-6 md:w-6" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un fournisseur..." className={`${champ} pl-9 md:pl-12`} aria-label="Rechercher un fournisseur" />
      </div>

      <div className="overflow-hidden rounded-xl border-2 border-d bg-white md:rounded-2xl">
        <table className="w-full table-fixed text-xs md:text-sm">
          <thead className="bg-d/30 text-left">
            <tr>
              <th className="w-[38%] px-2 py-2 font-bold md:px-3">Fournisseur</th>
              <th className="w-[17%] px-2 py-2 text-right font-bold md:px-3">Kg Livré</th>
              <th className="w-[30%] px-2 py-2 font-bold md:px-3">Statut Paiement</th>
              <th className="w-[15%] px-1 py-2"><span className="sr-only">Appeler</span></th>
            </tr>
          </thead>
          <tbody>
            {filtre.map((m) => {
              const st = STATUTS[m.statut_paiement] ?? STATUTS['non payé']
              return (
                <tr key={m.id} className="border-t border-stone-100 align-top">
                  <td className="px-2 py-2 md:px-3">
                    <div className="break-words font-bold">{m.nom_complet}</div>
                    <div className="text-[11px] text-stone-500 md:text-xs">
                      {m.village}{m.surface_ha > 0 ? ` · ${String(m.surface_ha).replace('.', ',')} ha` : ''}
                    </div>
                    {m.montant_du_fcfa > 0 && (
                      <div className="text-[11px] font-semibold text-red-600 md:text-xs">À payer {fcfa(m.montant_du_fcfa)} F</div>
                    )}
                  </td>
                  <td className="px-2 py-2 text-right font-bold md:px-3">{kg(m.kg_livre)}</td>
                  <td className="px-2 py-2 md:px-3">
                    <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold md:text-xs ${st.classe}`}>{st.label}</span>
                  </td>
                  <td className="px-1 py-2 text-center">
                    {m.telephone && (
                      <a href={`tel:${m.telephone.replace(/\s/g, '')}`} aria-label={`Appeler ${m.nom_complet}`} className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-g text-white active:scale-95">
                        <Phone size={16} />
                      </a>
                    )}
                  </td>
                </tr>
              )
            })}
            {filtre.length === 0 && (
              <tr><td colSpan={4} className="px-3 py-4 text-stone-500">Aucun fournisseur trouvé. Vérifiez l’orthographe ou ajoutez-le.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <button onClick={() => setOuvert(true)} className="fixed bottom-20 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full bg-g px-5 py-2 text-sm font-extrabold text-white shadow-xl active:scale-95 md:bottom-24 md:px-7 md:py-4 md:text-lg">
        <Plus className="h-4 w-4 md:h-6 md:w-6" strokeWidth={3} />Ajouter un fournisseur
      </button>

      {ouvert && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50" onClick={() => setOuvert(false)}>
          <div className="max-h-[90vh] w-full max-w-md space-y-2 overflow-y-auto rounded-t-3xl bg-b p-4 md:space-y-3 md:p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold md:text-xl">Nouveau fournisseur</h2>
              <button onClick={() => setOuvert(false)} aria-label="Fermer"><X /></button>
            </div>
            <input className={champ} placeholder="Nom (coopérative ou cultivateur)" value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} />
            {coops.length > 1 && (
              <select className={champ} value={f.zone || coops[0]?.id} onChange={(e) => setF({ ...f, zone: e.target.value })} aria-label="Zone">
                {coops.map((c) => <option key={c.id} value={c.id}>{c.village}</option>)}
              </select>
            )}
            <input className={champ} placeholder="Téléphone (+221...)" inputMode="tel" value={f.telephone} onChange={(e) => setF({ ...f, telephone: e.target.value })} />
            <input className={champ} placeholder="Surface (ha)" inputMode="decimal" value={f.surface} onChange={(e) => setF({ ...f, surface: e.target.value })} />
            <input className={champ} placeholder="Kg livrés" inputMode="numeric" value={f.kg} onChange={(e) => setF({ ...f, kg: e.target.value.replace(/\D/g, '') })} />
            <select className={champ} value={f.statut} onChange={(e) => setF({ ...f, statut: e.target.value as Statut })} aria-label="Statut de paiement">
              <option value="non payé">Non payé</option>
              <option value="en attente">En attente</option>
              <option value="payé">Payé</option>
            </select>
            <input className={champ} placeholder="Montant à payer (FCFA)" inputMode="numeric" value={f.montant} onChange={(e) => setF({ ...f, montant: e.target.value.replace(/\D/g, '') })} />
            {erreur && <p className="text-sm font-semibold text-red-600">{erreur}</p>}
            <button onClick={ajouter} disabled={busy || !f.nom.trim()} className="w-full rounded-xl bg-g py-3 text-base font-extrabold text-white disabled:opacity-40 md:rounded-2xl md:py-4 md:text-xl">
              {busy ? 'Enregistrement…' : 'Ajouter le fournisseur'}
            </button>
          </div>
        </div>
      )}
    </main>
  )
}