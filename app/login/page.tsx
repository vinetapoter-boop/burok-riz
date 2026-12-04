'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Wheat } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/useAuth'

const champ = 'w-full rounded-xl border-2 border-stone-300 bg-white px-4 py-3 text-lg outline-none focus:border-g'

export default function Login() {
  const router = useRouter()
  const { session, role } = useAuth()
  const [email, setEmail] = useState('')
  const [mdp, setMdp] = useState('')
  const [busy, setBusy] = useState(false)
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    if (session && role) router.replace('/')
  }, [session, role, router])

  const connexion = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setErreur('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: mdp })
    setBusy(false)
    if (error) setErreur('Email ou mot de passe incorrect.')
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 p-6">
      <div className="flex items-center gap-3">
        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-g">
          <Wheat size={36} color="#D4B678" />
        </div>
        <div>
          <div className="text-2xl font-extrabold text-g">BUROK RIZ</div>
          <div className="text-sm text-stone-500">par CASA ART S.U.A.R.L</div>
        </div>
      </div>
      <form onSubmit={connexion} className="space-y-3">
        <input className={champ} type="email" placeholder="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className={champ} type="password" placeholder="Mot de passe" autoComplete="current-password" value={mdp} onChange={(e) => setMdp(e.target.value)} required />
        {erreur && <p className="font-semibold text-red-600">{erreur}</p>}
        <button type="submit" disabled={busy} className="w-full rounded-2xl bg-g py-5 text-xl font-extrabold text-white disabled:opacity-40">
          {busy ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>
    </main>
  )
}