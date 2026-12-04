'use client'
import { useCoop } from '@/lib/useCoop'
import { useAuth } from '@/lib/useAuth'
import { kg, fcfa } from '@/lib/format'

export default function Admin() {
  const { coops, loading, error } = useCoop()
  const { role } = useAuth()
  if (role !== 'admin') return <p className="p-4 font-semibold text-stone-600">Accès réservé à l’équipe Burok Senegal.</p>
  if (error) return <p className="p-4 font-semibold text-red-600">Erreur Supabase : {error}</p>
  if (loading) return <p className="p-4 text-stone-500">Chargement…</p>

  const tonnes = coops.reduce((a, c) => a + c.stock_kg, 0) / 1000
  const membres = coops.reduce((a, c) => a + c.nb_membres, 0)
  const revenus = coops.reduce((a, c) => a + Number(c.revenus_fcfa), 0)
  const kpi = [
    ['Coopératives', String(coops.length)],
    ['Tonnes', `${tonnes.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} T`],
    ['Revenus', `${fcfa(revenus)} FCFA`],
    ['Membres', kg(membres)],
  ]
  const pins: [string, number, number][] = [['Dagana', 150, 70], ['Podor', 230, 40], ['Ross-Béthio', 60, 120]]

  return (
    <main className="space-y-5 p-4">
      <div className="rounded-2xl bg-g p-4 text-white">
        <div className="text-xl font-extrabold">Admin Burok Senegal</div>
        <div className="text-sm text-white/80">Vue d’ensemble du réseau</div>
      </div>

      <section className="grid grid-cols-2 gap-3">
        {kpi.map(([l, v]) => (
          <div key={l} className="rounded-2xl border-2 border-d bg-white p-4">
            <div className="text-sm font-semibold text-stone-500">{l}</div>
            <div className="mt-1 text-2xl font-extrabold text-g">{v}</div>
          </div>
        ))}
      </section>

      <section>
        <h2 className="mb-2 text-lg font-extrabold">Coopératives actives</h2>
        <div className="overflow-x-auto rounded-2xl border-2 border-d bg-white">
          <table className="w-full min-w-[480px] text-sm">
            <thead className="bg-d/30 text-left">
              <tr>{['Coopérative', 'Village', 'Membres', 'Stock', 'Paiement'].map((h) => <th key={h} className="px-3 py-2 font-bold">{h}</th>)}</tr>
            </thead>
            <tbody>
              {coops.map((c) => (
                <tr key={c.id} className="border-t border-stone-100">
                  <td className="px-3 py-3 font-semibold">{c.nom_cooperative}</td>
                  <td className="px-3">{c.village}</td>
                  <td className="px-3">{c.nb_membres}</td>
                  <td className="px-3 font-bold">{(c.stock_kg / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} T</td>
                  <td className="px-3">
                    <span className={`rounded-full px-3 py-1 text-xs font-bold text-white ${c.statut_paiement === 'payé' ? 'bg-g' : 'bg-red-600'}`}>
                      {c.statut_paiement === 'payé' ? 'Payé' : 'En retard'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border-2 border-d bg-white p-4">
        <h2 className="text-lg font-extrabold">Vallée du Fleuve</h2>
        <svg viewBox="0 0 300 160" className="mt-2 w-full rounded-xl" role="img" aria-label="Carte de la vallée du fleuve Sénégal">
          <rect width="300" height="160" fill="#FEF3C7" />
          <path d="M0 150 C60 120 90 100 140 85 S230 60 300 20" stroke="#38bdf8" strokeWidth="14" fill="none" strokeLinecap="round" opacity=".7" />
          {pins.map(([n, x, y]) => (
            <g key={n}>
              <path d={`M${x} ${y - 4}c0 0-9-9-9-16a9 9 0 0 1 18 0c0 7-9 16-9 16z`} fill="#16A34A" />
              <circle cx={x} cy={y - 20} r="3.5" fill="#D4B678" />
              <text x={x} y={y + 12} textAnchor="middle" fontSize="11" fontWeight="700" fill="#1c1917">{n}</text>
            </g>
          ))}
        </svg>
        <div className="mt-3 rounded-xl bg-g/10 p-3 font-bold text-g">
          Focus : {coops.length} coopératives · {tonnes.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} T de riz
        </div>
      </section>
    </main>
  )
}