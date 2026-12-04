'use client'
import { createContext, useContext, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'

type Auth = { session: Session | null; role: 'admin' | 'cooperative' | null; loading: boolean }

const AuthCtx = createContext<Auth>({ session: null, role: null, loading: true })

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [role, setRole] = useState<Auth['role']>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const charger = async (s: Session | null) => {
      setSession(s)
      if (!s) {
        setRole(null)
        setLoading(false)
        return
      }
      const { data } = await supabase.from('profils').select('role').eq('user_id', s.user.id).maybeSingle()
      setRole((data?.role as Auth['role']) ?? null)
      setLoading(false)
    }
    supabase.auth.getSession().then(({ data }) => charger(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setTimeout(() => charger(s), 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  return <AuthCtx.Provider value={{ session, role, loading }}>{children}</AuthCtx.Provider>
}

export const useAuth = () => useContext(AuthCtx)