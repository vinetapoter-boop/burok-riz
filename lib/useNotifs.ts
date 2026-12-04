'use client'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useAuth } from './useAuth'

export type Notif = { id: string; type: string; message: string; created_at: string }

let ctx: AudioContext | null = null

// Les navigateurs n'autorisent le son qu'après un premier toucher de l'écran
export function debloquerSon() {
  if (typeof window === 'undefined') return
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return
  if (!ctx) ctx = new AC()
  if (ctx.state === 'suspended') ctx.resume()
}

export function bip() {
  try {
    const c = ctx
    if (!c || c.state !== 'running') return
    const notes = [880, 1175]
    notes.forEach((freq, i) => {
      const o = c.createOscillator()
      const g = c.createGain()
      const t = c.currentTime + i * 0.22
      o.type = 'sine'
      o.frequency.value = freq
      g.gain.setValueAtTime(0.25, t)
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.35)
      o.connect(g)
      g.connect(c.destination)
      o.start(t)
      o.stop(t + 0.35)
    })
    navigator.vibrate?.(200)
  } catch {
    /* son indisponible */
  }
}

export function useNotifs() {
  const { session, role } = useAuth()
  const userId = session?.user.id
  const [notifs, setNotifs] = useState<Notif[]>([])
  const [lueLe, setLueLe] = useState(() => new Date().toISOString())
  const [nonLues, setNonLues] = useState(0)

  useEffect(() => {
    if (!userId || role !== 'admin') return
    let actif = true
    window.addEventListener('pointerdown', debloquerSon)

    const init = async () => {
      const [p, n] = await Promise.all([
        supabase.from('profils').select('notifs_lues_le').eq('user_id', userId).maybeSingle(),
        supabase
          .from('notifications')
          .select('id,type,message,created_at')
          .order('created_at', { ascending: false })
          .limit(20),
      ])
      if (!actif) return
      const lu = (p.data?.notifs_lues_le as string | undefined) ?? new Date().toISOString()
      const liste = (n.data ?? []) as Notif[]
      setLueLe(lu)
      setNotifs(liste)
      setNonLues(liste.filter((x) => new Date(x.created_at) > new Date(lu)).length)
    }
    init()

    const canal = supabase
      .channel('notifs-admin')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, (payload) => {
        const n = payload.new as Notif
        setNotifs((l) => [n, ...l].slice(0, 20))
        setNonLues((c) => c + 1)
        bip()
      })
      .subscribe()

    return () => {
      actif = false
      window.removeEventListener('pointerdown', debloquerSon)
      supabase.removeChannel(canal)
    }
  }, [userId, role])

  const marquerLues = useCallback(async () => {
    setNonLues(0)
    setLueLe(new Date().toISOString())
    await supabase.rpc('marquer_notifs_lues')
  }, [])

  return { notifs, nonLues, lueLe, marquerLues }
}