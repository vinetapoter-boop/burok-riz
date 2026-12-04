'use client'
import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Wheat, Home as HomeIcon, Package, Users, ShieldCheck, LogOut } from 'lucide-react'
import { AuthProvider, useAuth } from '@/lib/useAuth'
import { supabase } from '@/lib/supabase'
import Cloche from '@/components/Cloche'

const tabs = [
  { href: '/', label: 'Accueil', Icon: HomeIcon },
  { href: '/stock', label: 'Stock', Icon: Package },
  { href: '/membres', label: 'Fournisseurs', Icon: Users },
  { href: '/admin', label: 'Admin', Icon: ShieldCheck },
]

function Inner({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  const router = useRouter()
  const { session, role, loading } = useAuth()
  const surLogin = path === '/login'

  useEffect(() => {
    if (!loading && !session && !surLogin) router.replace('/login')
  }, [loading, session, surLogin, router])

  if (surLogin) return <>{children}</>
  if (loading || !session) return <p className="p-6 text-stone-500">Chargement…</p>

  const deconnexion = () => supabase.auth.signOut()

  if (!role) {
    return (
      <div className="mx-auto max-w-md space-y-4 p-6">
        <p className="font-semibold">Votre compte n’est pas encore activé. Contactez CASA ART S.U.A.R.L.</p>
        <button onClick={deconnexion} className="rounded-xl bg-g px-5 py-3 font-bold text-white">Se déconnecter</button>
      </div>
    )
  }

  const visibles = tabs.filter((t) => t.href !== '/admin' || role === 'admin')

  return (
    <div className="relative mx-auto min-h-screen w-full max-w-md overflow-x-clip pb-24 md:pb-28">
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b-4 border-d bg-white px-3 py-2 md:gap-3 md:px-4 md:py-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-g md:h-11 md:w-11 md:rounded-xl">
          <Wheat className="h-5 w-5 md:h-7 md:w-7" color="#D4B678" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-lg font-extrabold leading-tight text-g md:text-xl">BUROK RIZ</div>
          <div className="truncate text-[11px] text-stone-500 md:text-xs">par CASA ART S.U.A.R.L</div>
        </div>
        {role === 'admin' && <Cloche />}
        <button onClick={deconnexion} aria-label="Se déconnecter" className="rounded-full p-2 text-stone-500">
          <LogOut className="h-5 w-5 md:h-6 md:w-6" />
        </button>
      </header>
      {children}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${visibles.length}, 1fr)` }}>
          {visibles.map(({ href, label, Icon }) => {
            const actif = href === '/' ? path === '/' : path.startsWith(href)
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center gap-0.5 py-2 text-xs font-bold md:gap-1 md:py-3 md:text-sm ${actif ? 'text-g' : 'text-stone-400'}`}
              >
                <span className={`rounded-full px-4 py-0.5 md:px-5 md:py-1 ${actif ? 'bg-g/15' : ''}`}>
                  <Icon className="h-5 w-5 md:h-[26px] md:w-[26px]" />
                </span>
                {label}
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}

export default function Shell({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <Inner>{children}</Inner>
    </AuthProvider>
  )
}