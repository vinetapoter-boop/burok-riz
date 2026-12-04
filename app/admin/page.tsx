'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useCoop } from '@/lib/useCoop'
import { useAuth } from '@/lib/useAuth'
import { kg, fcfa } from '@/lib/format'

const MOYENS = ['Wave', 'Orange Money', 'Espèces', 'Autre']

export default function Admin() {
  const { coops, loading, error } = useCoop()
  const { role } = useAuth()
  const [pay, setPay] = useState<{ moyen: string; montant_fcfa: number }[]>([])

  useEffect(() => {
    if (role !== 'admin') return
    supabase
      .from('paiements')
      .select('moyen,montant_fcfa')
      .then(({ data }) => setPay((data ?? []) as { moyen: string; montant_fcfa: number }[]))
  }, [role])

  if (role !== 'admin') return <p className="p-3 font-semibold text-stone-600 md:p-4">Accès réservé à l’équipe CASA ART S.U.A.R.L.</p>
  if (error) return <p className="p-3 font-semibold text-red-600 md:p-4">Erreur Supabase : {error}</p>
  if (loading) return <p className="p-3 text-stone-500 md:p-4">Chargement…</p>

  const fournisseurs = coops.reduce((a, c) => a + c.nb_membres, 0)
  const stock = coops.reduce((a, c) => a + c.stock_kg, 0)
  const livre = coops.reduce((a, c) => a + c.kg_livre_total, 0)
  const aPayer = coops.reduce((a, c) => a + Number(c.total_a_payer), 0)
  const dejaPaye = coops.reduce((a, c) => a + Number(c.total_paye), 0)
  const kpi = [
    ['Fournisseurs', String(fournisseurs)],
    ['Stock Emanay', `${kg(stock)} kg`],
    ['Total à payer', `${fcfa(aPayer)} F`],
    ['Déjà payé', `${fcfa(dejaPaye)} F`],
  ]
  const parMoyen = MOYENS.map((m) => {
    const lignes = pay.filter((p) => p.moyen === m)
    return { m, nb: lignes.length, total: lignes.reduce((a, p) => a + p.montant_fcfa, 0) }
  })

  return (
    <main className="space-y-3 p-3 md:space-y-5 md:p-4">
      <div className="rounded-xl bg-g p-3 text-white md:rounded-2xl md:p-4">
        <div className="text-base font-extrabold md:text-xl">Admin CASA ART S.U.A.R.L</div>
        <div className="text-xs text-white/80 md:text-sm">Vue d’ensemble du riz Emanay</div>
      </div>

      <section className="grid grid-cols-2 gap-3">
        {kpi.map(([l, v]) => (
          <div key={l} className="rounded-xl border-2 border-d bg-white p-3 md:rounded-2xl md:p-4">
            <div className="text-xs font-semibold text-stone-500 md:text-sm">{l}</div>
            <div className="mt-1 break-words text-lg font-extrabold text-g md:text-2xl">{v}</div>
          </div>
        ))}
      </section>

      <section>
        <h2 className="mb-2 text-base font-extrabold md:text-lg">Zones de collecte</h2>
        <div className="overflow-hidden rounded-xl border-2 border-d bg-white md:rounded-2xl">
          <table className="w-full text-xs md:text-sm">
            <thead className="bg-d/30 text-left">
              <tr>
                <th className="px-2 py-2 font-bold md:px-3">Zone</th>
                <th className="hidden px-2 py-2 font-bold md:table-cell md:px-3">Village</th>
                <th className="px-2 py-2 font-bold md:px-3">Fourn.</th>
                <th className="px-2 py-2 font-bold md:px-3">Stock</th>
                <th className="px-2 py-2 font-bold md:px-3">Paiement</th>
              </tr>
            </thead>
            <tbody>
              {coops.map((c) => {
                const du = Number(c.total_a_payer) > 0
                return (
                  <tr key={c.id} className="border-t border-stone-100">
                    <td className="px-2 py-2 font-semibold md:px-3 md:py-3">{c.nom_cooperative}</td>
                    <td className="hidden px-2 md:table-cell md:px-3">{c.village}</td>
                    <td className="px-2 py-2 md:px-3">{c.nb_membres}</td>
                    <td className="px-2 py-2 font-bold md:px-3">{kg(c.stock_kg)} kg</td>
                    <td className="px-2 py-2 md:px-3">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold text-white md:px-3 md:py-1 md:text-xs ${du ? 'bg-red-600' : 'bg-g'}`}>
                        {du ? 'À payer' : 'Payé'}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-base font-extrabold md:text-lg">Paiements par moyen</h2>
        <div className="overflow-hidden rounded-xl border-2 border-d bg-white md:rounded-2xl">
          <table className="w-full text-xs md:text-sm">
            <thead className="bg-d/30 text-left">
              <tr>
                <th className="px-2 py-2 font-bold md:px-3">Moyen</th>
                <th className="px-2 py-2 text-right font-bold md:px-3">Paiements</th>
                <th className="px-2 py-2 text-right font-bold md:px-3">Montant</th>
              </tr>
            </thead>
            <tbody>
              {parMoyen.map((r) => (
                <tr key={r.m} className="border-t border-stone-100">
                  <td className="px-2 py-2 font-semibold md:px-3">{r.m}</td>
                  <td className="px-2 py-2 text-right md:px-3">{r.nb}</td>
                  <td className="px-2 py-2 text-right font-bold md:px-3">{fcfa(r.total)} F</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl bg-g/10 p-3 text-sm font-bold text-g md:rounded-2xl md:p-4 md:text-base">
        Focus : {coops.map((c) => c.village).join(' · ')} — {kg(livre)} kg livrés
      </section>
    </main>
  )
}