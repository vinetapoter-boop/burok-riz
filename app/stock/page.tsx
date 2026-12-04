'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Camera } from 'lucide-react'
import { supabase, type Mouvement } from '@/lib/supabase'
import { useCoop } from '@/lib/useCoop'
import { kg, jour } from '@/lib/format'

const champ = 'w-full rounded-lg border-2 border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-g md:rounded-xl md:px-4 md:py-3 md:text-lg'

export default function Stock() {
  const { coops, refresh } = useCoop()
  const [type, setType] = useState<'entrée' | 'sortie'>('entrée')
  const [zoneId, setZoneId] = useState('')
  const [qte, setQte] = useState('500')
  const [membreId, setMembreId] = useState('')
  const [desc, setDesc] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const [membres, setMembres] = useState<{ id: string; nom_complet: string }[]>([])
  const [historique, setHistorique] = useState<Mouvement[]>([])
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)

  const zone = coops.find((c) => c.id === (zoneId || coops[0]?.id))
  const coopId = zone?.id ?? ''

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('type') === 'sortie') setType('sortie')
  }, [])

  const apercu = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo])

  const charger = useCallback(async () => {
    if (!coopId) return
    const [m, h] = await Promise.all([
      supabase.from('membres').select('id,nom_complet').eq('cooperative_id', coopId).order('nom_complet'),
      supabase
        .from('stocks')
        .select('id,type,quantite_kg,description,photo_url,created_at,membres(nom_complet)')
        .eq('cooperative_id', coopId)
        .order('created_at', { ascending: false })
        .limit(20),
    ])
    setMembres(m.data ?? [])
    setHistorique((h.data ?? []) as unknown as Mouvement[])
  }, [coopId])

  useEffect(() => {
    charger()
  }, [charger])

  const q = parseInt(qte) || 0
  const stockTotal = coops.reduce((a, c) => a + c.stock_kg, 0)
  const stockZone = zone?.stock_kg ?? 0
  const trop = type === 'sortie' && q > stockZone
  const entree = type === 'entrée'

  const enregistrer = async () => {
    if (!coopId || q <= 0 || trop) return
    setBusy(true)
    setMsg(null)
    let photo_url: string | null = null
    if (photo) {
      const chemin = `${coopId}/${Date.now()}-${photo.name.replace(/[^a-zA-Z0-9.]/g, '_')}`
      const up = await supabase.storage.from('recus').upload(chemin, photo)
      if (up.error) {
        setBusy(false)
        return setMsg({ ok: false, t: `Photo non envoyée : ${up.error.message}` })
      }
      photo_url = supabase.storage.from('recus').getPublicUrl(chemin).data.publicUrl
    }
    const { error } = await supabase.from('stocks').insert({
      cooperative_id: coopId,
      membre_id: membreId || null,
      type,
      quantite_kg: q,
      description: desc.trim() || null,
      photo_url,
    })
    setBusy(false)
    if (error) return setMsg({ ok: false, t: error.message })
    setMsg({ ok: true, t: `${entree ? 'Entrée' : 'Sortie'} de ${kg(q)} kg enregistrée` })
    setQte('')
    setDesc('')
    setPhoto(null)
    charger()
    refresh()
  }

  return (
    <main className="space-y-3 p-3 md:space-y-4 md:p-4">
      <h1 className="text-base font-extrabold md:text-xl">Stock Riz Emanay</h1>
      <p className="text-xs text-stone-600 md:text-base">
        Stock total : <b className="text-g">{kg(stockTotal)} kg</b>
        {coops.length > 1 && <> · {zone?.village} : <b className="text-g">{kg(stockZone)} kg</b></>}
      </p>

      <div className="grid grid-cols-2 rounded-xl border-2 border-d bg-white p-1 md:rounded-2xl">
        {(['entrée', 'sortie'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setType(t)}
            className={`rounded-lg py-2 text-base font-extrabold md:rounded-xl md:py-4 md:text-xl ${type === t ? (t === 'entrée' ? 'bg-g text-white' : 'bg-red-500 text-white') : 'text-stone-500'}`}
          >
            {t === 'entrée' ? 'Entrée' : 'Sortie'}
          </button>
        ))}
      </div>

      {coops.length > 1 && (
        <div>
          <label htmlFor="z" className="text-sm font-bold md:text-base">Zone</label>
          <select id="z" value={zone?.id ?? ''} onChange={(e) => { setZoneId(e.target.value); setMembreId('') }} className={`${champ} mt-1`}>
            {coops.map((c) => <option key={c.id} value={c.id}>{c.village}</option>)}
          </select>
        </div>
      )}

      <div>
        <label htmlFor="q" className="text-sm font-bold md:text-base">Quantité</label>
        <div className="mt-1 flex items-baseline rounded-xl border-2 border-d bg-white px-3 py-1 md:rounded-2xl md:px-4 md:py-2">
          <input id="q" inputMode="numeric" value={qte} onChange={(e) => setQte(e.target.value.replace(/\D/g, ''))} placeholder="500" className="w-full bg-transparent text-4xl font-extrabold text-g outline-none md:text-6xl" />
          <span className="text-xl font-bold text-stone-400 md:text-3xl">kg</span>
        </div>
        {trop && <p className="mt-1 text-sm font-semibold text-red-600">Sortie supérieure au stock ({kg(stockZone)} kg). Réduisez la quantité.</p>}
      </div>

      <div>
        <label htmlFor="m" className="text-sm font-bold md:text-base">Fournisseur</label>
        <select id="m" value={membreId} onChange={(e) => setMembreId(e.target.value)} className={`${champ} mt-1`}>
          <option value="">Aucun fournisseur</option>
          {membres.map((m) => <option key={m.id} value={m.id}>{m.nom_complet}</option>)}
        </select>
      </div>

      <div>
        <label htmlFor="d" className="text-sm font-bold md:text-base">Description</label>
        <input id="d" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Ex: Livraison parcelle Nord" className={`${champ} mt-1`} />
      </div>

      <label className="block cursor-pointer rounded-xl border-2 border-dashed border-g bg-white/60 p-3 text-center text-sm font-bold text-g md:rounded-2xl md:p-5 md:text-base">
        <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
        {apercu ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={apercu} alt="Reçu" className="mx-auto max-h-32 rounded-lg md:max-h-40" />
        ) : (
          <div className="flex flex-col items-center gap-1">
            <Camera className="h-6 w-6 md:h-9 md:w-9" />Téléverser photo
            <span className="text-xs font-normal text-stone-500 md:text-sm">Photo du reçu</span>
          </div>
        )}
      </label>

      {msg && <p role="status" className={`text-sm font-semibold ${msg.ok ? 'text-g' : 'text-red-600'}`}>{msg.t}</p>}

      <button onClick={enregistrer} disabled={busy || q <= 0 || trop} className={`w-full rounded-xl py-3 text-base font-extrabold text-white shadow active:scale-95 disabled:opacity-40 md:rounded-2xl md:py-6 md:text-2xl ${entree ? 'bg-g' : 'bg-red-500'}`}>
        {busy ? 'Enregistrement…' : `Enregistrer ${q > 0 ? kg(q) + 'kg' : ''}`}
      </button>

      <section>
        <h2 className="mb-2 text-base font-extrabold md:text-lg">Historique</h2>
        <div className="overflow-hidden rounded-xl border-2 border-d bg-white md:rounded-2xl">
          <table className="w-full table-fixed text-xs md:text-sm">
            <thead className="bg-d/30 text-left">
              <tr>
                <th className="w-[17%] px-2 py-2 font-bold md:px-3">Date</th>
                <th className="w-[19%] px-2 py-2 font-bold md:px-3">Type</th>
                <th className="w-[20%] px-2 py-2 text-right font-bold md:px-3">Kg</th>
                <th className="w-[44%] px-2 py-2 font-bold md:px-3">Détail</th>
              </tr>
            </thead>
            <tbody>
              {historique.map((s) => (
                <tr key={s.id} className="border-t border-stone-100 align-top">
                  <td className="px-2 py-2 md:px-3">{jour(s.created_at)}</td>
                  <td className={`px-2 py-2 font-bold md:px-3 ${s.type === 'entrée' ? 'text-g' : 'text-red-600'}`}>{s.type === 'entrée' ? 'Entrée' : 'Sortie'}</td>
                  <td className="px-2 py-2 text-right font-bold md:px-3">{kg(s.quantite_kg)}</td>
                  <td className="px-2 py-2 md:px-3">
                    <div className="break-words">{s.membres?.nom_complet ?? s.description ?? '-'}</div>
                    {s.membres && s.description && <div className="break-words text-[11px] text-stone-500 md:text-xs">{s.description}</div>}
                    {s.photo_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.photo_url} alt="Reçu" className="mt-1 h-8 w-8 rounded object-cover" />
                    )}
                  </td>
                </tr>
              ))}
              {historique.length === 0 && (
                <tr><td colSpan={4} className="px-3 py-4 text-stone-500">Aucun mouvement.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}