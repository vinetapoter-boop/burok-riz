'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Camera } from 'lucide-react'
import { supabase, type Mouvement } from '@/lib/supabase'
import { useCoop } from '@/lib/useCoop'
import { kg, jour } from '@/lib/format'

const champ = 'w-full rounded-xl border-2 border-stone-300 bg-white px-4 py-3 text-lg outline-none focus:border-g'

export default function Stock() {
  const { coop, coopId, refresh } = useCoop()
  const [type, setType] = useState<'entrée' | 'sortie'>('entrée')
  const [qte, setQte] = useState('500')
  const [membreId, setMembreId] = useState('')
  const [desc, setDesc] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const [membres, setMembres] = useState<{ id: string; nom_complet: string }[]>([])
  const [historique, setHistorique] = useState<Mouvement[]>([])
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)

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
  const stock = coop?.stock_kg ?? 0
  const trop = type === 'sortie' && q > stock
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
    <main className="space-y-4 p-4">
      <h1 className="text-xl font-extrabold">Stock · {coop?.village ?? '…'}</h1>
      <p className="text-stone-600">Stock actuel : <b className="text-g">{kg(stock)} kg</b></p>

      <div className="grid grid-cols-2 rounded-2xl border-2 border-d bg-white p-1">
        {(['entrée', 'sortie'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setType(t)}
            className={`rounded-xl py-4 text-xl font-extrabold ${type === t ? (t === 'entrée' ? 'bg-g text-white' : 'bg-red-500 text-white') : 'text-stone-500'}`}
          >
            {t === 'entrée' ? 'Entrée' : 'Sortie'}
          </button>
        ))}
      </div>

      <div>
        <label htmlFor="q" className="font-bold">Quantité</label>
        <div className="mt-1 flex items-baseline rounded-2xl border-2 border-d bg-white px-4 py-2">
          <input id="q" inputMode="numeric" value={qte} onChange={(e) => setQte(e.target.value.replace(/\D/g, ''))} placeholder="500" className="w-full bg-transparent text-6xl font-extrabold text-g outline-none" />
          <span className="text-3xl font-bold text-stone-400">kg</span>
        </div>
        {trop && <p className="mt-1 font-semibold text-red-600">Sortie supérieure au stock ({kg(stock)} kg). Réduisez la quantité.</p>}
      </div>

      <div>
        <label htmlFor="m" className="font-bold">Membre</label>
        <select id="m" value={membreId} onChange={(e) => setMembreId(e.target.value)} className={`${champ} mt-1`}>
          <option value="">Aucun membre</option>
          {membres.map((m) => <option key={m.id} value={m.id}>{m.nom_complet}</option>)}
        </select>
      </div>

      <div>
        <label htmlFor="d" className="font-bold">Description</label>
        <input id="d" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Ex: Récolte parcelle Nord" className={`${champ} mt-1`} />
      </div>

      <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-g bg-white/60 p-5 text-center font-bold text-g">
        <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
        {apercu ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={apercu} alt="Reçu" className="mx-auto max-h-40 rounded-lg" />
        ) : (
          <div className="flex flex-col items-center gap-1">
            <Camera size={34} />Téléverser photo
            <span className="text-sm font-normal text-stone-500">Photo du reçu</span>
          </div>
        )}
      </label>

      {msg && <p role="status" className={`font-semibold ${msg.ok ? 'text-g' : 'text-red-600'}`}>{msg.t}</p>}

      <button onClick={enregistrer} disabled={busy || q <= 0 || trop} className={`w-full rounded-2xl py-6 text-2xl font-extrabold text-white shadow active:scale-95 disabled:opacity-40 ${entree ? 'bg-g' : 'bg-red-500'}`}>
        {busy ? 'Enregistrement…' : `Enregistrer ${q > 0 ? kg(q) + 'kg' : ''}`}
      </button>

      <section>
        <h2 className="mb-2 mt-2 text-lg font-extrabold">Historique</h2>
        <ul className="space-y-2">
          {historique.map((s) => (
            <li key={s.id} className="flex items-center gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3">
              <span className={`h-3 w-3 shrink-0 rounded-full ${s.type === 'entrée' ? 'bg-g' : 'bg-red-500'}`} />
              <div className="min-w-0 flex-1">
                <div className="font-bold">{s.type === 'entrée' ? 'Entrée' : 'Sortie'} {kg(s.quantite_kg)}kg - {s.membres?.nom_complet ?? s.description}</div>
                <div className="truncate text-xs text-stone-500">{s.membres ? `${s.description ?? ''} · ` : ''}{jour(s.created_at)}</div>
              </div>
              {s.photo_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.photo_url} alt="Reçu" className="h-10 w-10 rounded object-cover" />
              )}
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}