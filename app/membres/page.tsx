'use client'
import { useCallback, useEffect, useState } from 'react'
import { Phone, Plus, Search, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useCoop } from '@/lib/useCoop'
import { useAuth } from '@/lib/useAuth'
import { fcfa, kg } from '@/lib/format'

type Statut = 'payé' | 'en attente' | 'non payé'
const MOYENS = ['Wave', 'Orange Money', 'Espèces', 'Autre'] as const
type Moyen = (typeof MOYENS)[number]

type Fournisseur = {
  id: string
  nom_complet: string
  village: string | null
  telephone: string | null
  surface_ha: number
  kg_livre: number
  statut_paiement: Statut
  montant_total_fcfa: number
  montant_du_fcfa: number
}

type Paiement = {
  id: string
  montant_fcfa: number
  type: 'acompte' | 'solde'
  moyen: Moyen
  reference: string | null
  created_at: string
}

const STATUTS: Record<Statut, { label: string; classe: string }> = {
  'payé': { label: 'Payé', classe: 'bg-g text-white' },
  'en attente': { label: 'En attente', classe: 'bg-d text-stone-900' },
  'non payé': { label: 'Non payé', classe: 'bg-red-600 text-white' },
}

const champ = 'w-full rounded-lg border-2 border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-g md:rounded-xl md:px-4 md:py-3 md:text-lg'

const vide = { nom: '', zone: '', telephone: '', surface: '', kg: '', total: '' }
const videPaiement = { montant: '', moyen: 'Wave' as Moyen, ref: '' }

export default function Fournisseurs() {
  const { coops, refresh } = useCoop()
  const { role } = useAuth()
  const admin = role === 'admin'
  const [liste, setListe] = useState<Fournisseur[]>([])
  const [q, setQ] = useState('')
  const [ouvert, setOuvert] = useState(false)
  const [f, setF] = useState(vide)
  const [busy, setBusy] = useState(false)
  const [erreur, setErreur] = useState('')
  const [selId, setSelId] = useState<string | null>(null)
  const [paiements, setPaiements] = useState<Paiement[]>([])
  const [pf, setPf] = useState(videPaiement)
  const [totalEdit, setTotalEdit] = useState('')
  const [pbusy, setPbusy] = useState(false)
  const [pmsg, setPmsg] = useState<{ ok: boolean; t: string } | null>(null)

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('membres')
      .select('id,nom_complet,village,telephone,surface_ha,kg_livre,statut_paiement,montant_total_fcfa,montant_du_fcfa')
      .order('nom_complet')
    setListe((data ?? []) as Fournisseur[])
  }, [])

  const chargerPaiements = useCallback(async (id: string) => {
    const { data } = await supabase
      .from('paiements')
      .select('id,montant_fcfa,type,moyen,reference,created_at')
      .eq('membre_id', id)
      .order('created_at', { ascending: false })
    setPaiements((data ?? []) as Paiement[])
  }, [])

  useEffect(() => {
    charger()
  }, [charger])

  useEffect(() => {
    if (selId) chargerPaiements(selId)
    else setPaiements([])
  }, [selId, chargerPaiements])

  const sel = liste.find((m) => m.id === selId) ?? null
  const zone = coops.find((c) => c.id === (f.zone || coops[0]?.id))

  const ouvrirFiche = (m: Fournisseur) => {
    setSelId(m.id)
    setTotalEdit(String(m.montant_total_fcfa))
    setPf(videPaiement)
    setPmsg(null)
  }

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
      montant_total_fcfa: admin ? parseInt(f.total) || 0 : 0,
    })
    setBusy(false)
    if (error) return setErreur(error.message)
    setF(vide)
    setOuvert(false)
    charger()
    refresh()
  }

  const payer = async () => {
    const montant = parseInt(pf.montant) || 0
    if (!sel || montant <= 0) return
    setPbusy(true)
    setPmsg(null)
    const { error } = await supabase.from('paiements').insert({
      membre_id: sel.id,
      montant_fcfa: montant,
      moyen: pf.moyen,
      reference: pf.ref.trim() || null,
    })
    setPbusy(false)
    if (error) return setPmsg({ ok: false, t: error.message })
    setPmsg({ ok: true, t: `${fcfa(montant)} F enregistrés (${pf.moyen})` })
    setPf({ montant: '', moyen: pf.moyen, ref: '' })
    await Promise.all([chargerPaiements(sel.id), charger()])
    refresh()
  }

  const changerTotal = async () => {
    if (!sel) return
    const n = parseInt(totalEdit) || 0
    const { error } = await supabase.from('membres').update({ montant_total_fcfa: n }).eq('id', sel.id)
    if (error) return setPmsg({ ok: false, t: error.message })
    setPmsg({ ok: true, t: 'Montant total mis à jour' })
    await charger()
    refresh()
  }

  const filtre = liste.filter((m) => `${m.nom_complet} ${m.village ?? ''}`.toLowerCase().includes(q.toLowerCase()))
  const totalKg = liste.reduce((a, m) => a + m.kg_livre, 0)
  const paye = paiements.reduce((a, p) => a + p.montant_fcfa, 0)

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
                <tr
                  key={m.id}
                  tabIndex={0}
                  onClick={() => ouvrirFiche(m)}
                  onKeyDown={(e) => { if (e.key === 'Enter') ouvrirFiche(m) }}
                  className="cursor-pointer border-t border-stone-100 align-top active:bg-d/20"
                >
                  <td className="px-2 py-2 md:px-3">
                    <div className="break-words font-bold">{m.nom_complet}</div>
                    <div className="text-[11px] text-stone-500 md:text-xs">
                      {m.village}{m.surface_ha > 0 ? ` · ${String(m.surface_ha).replace('.', ',')} ha` : ''}
                    </div>
                    {m.montant_du_fcfa > 0 && (
                      <div className="text-[11px] font-semibold text-red-600 md:text-xs">Reste {fcfa(m.montant_du_fcfa)} F</div>
                    )}
                  </td>
                  <td className="px-2 py-2 text-right font-bold md:px-3">{kg(m.kg_livre)}</td>
                  <td className="px-2 py-2 md:px-3">
                    <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold md:text-xs ${st.classe}`}>{st.label}</span>
                  </td>
                  <td className="px-1 py-2 text-center">
                    {m.telephone && (
                      <a href={`tel:${m.telephone.replace(/\s/g, '')}`} onClick={(e) => e.stopPropagation()} aria-label={`Appeler ${m.nom_complet}`} className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-g text-white active:scale-95">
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

      {sel && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50" onClick={() => setSelId(null)}>
          <div className="max-h-[90vh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-3xl bg-b p-4 md:p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="break-words text-base font-extrabold md:text-xl">{sel.nom_complet}</h2>
                <p className="text-xs text-stone-600 md:text-sm">{sel.village} · {kg(sel.kg_livre)} kg livrés</p>
              </div>
              <button onClick={() => setSelId(null)} aria-label="Fermer"><X /></button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg border-2 border-d bg-white p-2">
                <div className="text-[11px] text-stone-500 md:text-xs">Total</div>
                <div className="text-sm font-extrabold md:text-base">{fcfa(sel.montant_total_fcfa)} F</div>
              </div>
              <div className="rounded-lg border-2 border-d bg-white p-2">
                <div className="text-[11px] text-stone-500 md:text-xs">Déjà payé</div>
                <div className="text-sm font-extrabold text-g md:text-base">{fcfa(paye)} F</div>
              </div>
              <div className="rounded-lg border-2 border-d bg-white p-2">
                <div className="text-[11px] text-stone-500 md:text-xs">Reste</div>
                <div className="text-sm font-extrabold text-red-600 md:text-base">{fcfa(sel.montant_du_fcfa)} F</div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs md:text-sm">
              <span className={`inline-block rounded-full px-2 py-0.5 font-bold ${(STATUTS[sel.statut_paiement] ?? STATUTS['non payé']).classe}`}>
                {(STATUTS[sel.statut_paiement] ?? STATUTS['non payé']).label}
              </span>
              <span className="text-stone-500">Le statut se met à jour tout seul avec les paiements.</span>
            </div>

            <div>
              <h3 className="mb-1 text-sm font-extrabold md:text-base">Paiements</h3>
              <ul className="space-y-1">
                {paiements.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs md:text-sm">
                    <div className="min-w-0">
                      <div className="font-bold">{p.moyen} · {p.type === 'solde' ? 'Solde' : 'Acompte'}</div>
                      <div className="break-words text-[11px] text-stone-500">
                        {new Date(p.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: '2-digit' })}
                        {p.reference ? ` · ${p.reference}` : ''}
                      </div>
                    </div>
                    <div className="shrink-0 font-extrabold text-g">{fcfa(p.montant_fcfa)} F</div>
                  </li>
                ))}
                {paiements.length === 0 && <li className="text-xs text-stone-500">Aucun paiement enregistré.</li>}
              </ul>
            </div>

            {admin && (
              <div className="space-y-2 rounded-xl border-2 border-d bg-white p-3">
                <h3 className="text-sm font-extrabold md:text-base">Enregistrer un paiement</h3>
                <input className={champ} placeholder="Montant (FCFA)" inputMode="numeric" value={pf.montant} onChange={(e) => setPf({ ...pf, montant: e.target.value.replace(/\D/g, '') })} />
                <select className={champ} value={pf.moyen} onChange={(e) => setPf({ ...pf, moyen: e.target.value as Moyen })} aria-label="Moyen de paiement">
                  {MOYENS.map((mo) => <option key={mo} value={mo}>{mo}</option>)}
                </select>
                <input className={champ} placeholder="Référence ou précision (optionnel)" value={pf.ref} onChange={(e) => setPf({ ...pf, ref: e.target.value })} />
                <button onClick={payer} disabled={pbusy || !(parseInt(pf.montant) > 0)} className="w-full rounded-xl bg-g py-3 text-base font-extrabold text-white disabled:opacity-40 md:py-4 md:text-lg">
                  {pbusy ? 'Enregistrement…' : 'Enregistrer le paiement'}
                </button>

                <div className="border-t border-stone-200 pt-2">
                  <label htmlFor="tot" className="text-xs font-bold md:text-sm">Montant total dû (FCFA)</label>
                  <div className="mt-1 flex gap-2">
                    <input id="tot" className={champ} inputMode="numeric" value={totalEdit} onChange={(e) => setTotalEdit(e.target.value.replace(/\D/g, ''))} />
                    <button onClick={changerTotal} className="shrink-0 rounded-lg bg-d px-3 text-sm font-bold text-stone-900">OK</button>
                  </div>
                </div>
              </div>
            )}

            {pmsg && <p role="status" className={`text-sm font-semibold ${pmsg.ok ? 'text-g' : 'text-red-600'}`}>{pmsg.t}</p>}
          </div>
        </div>
      )}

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
            {admin && (
              <input className={champ} placeholder="Montant total dû (FCFA)" inputMode="numeric" value={f.total} onChange={(e) => setF({ ...f, total: e.target.value.replace(/\D/g, '') })} />
            )}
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