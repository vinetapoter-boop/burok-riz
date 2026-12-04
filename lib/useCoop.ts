'use client'
import { useCallback, useEffect, useState } from 'react'
import { supabase, type Coop } from './supabase'

export function useCoop() {
  const [coops, setCoops] = useState<Coop[]>([])
  const [coopId, setId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    const { data, error } = await supabase
      .from('cooperatives_resume')
      .select('*')
      .order('created_at')
    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }
    const list = (data ?? []) as Coop[]
    setCoops(list)
    setId((prev) => prev || list.find((c) => c.id === localStorage.getItem('coopId'))?.id || list[0]?.id || '')
    setLoading(false)
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const setCoopId = (id: string) => {
    setId(id)
    localStorage.setItem('coopId', id)
  }

  return { coops, coop: coops.find((c) => c.id === coopId), coopId, setCoopId, refresh, loading, error }
}