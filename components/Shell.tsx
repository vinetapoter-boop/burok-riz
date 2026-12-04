'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Wheat, Home as HomeIcon, Package, Users, ShieldCheck } from 'lucide-react'

const tabs = [
  { href: '/', label: 'Accueil', Icon: HomeIcon },
  { href: '/stock', label: 'Stock', Icon: Package },
  { href: '/membres', label: 'Membres', Icon: Users },
  { href: '/admin', label: 'Admin', Icon: ShieldCheck },
]

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  return (
    <div className="relative mx-auto min-h-screen max-w-md pb-28">
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b-4 border-d bg-white px-4 py-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-g">
          <Wheat size={28} color="#D4B678" />
        </div>
        <div>
          <div className="text-xl font-extrabold leading-tight text-g">BUROK RIZ</div>
          <div className="text-xs text-stone-500">par Burok Senegal</div>
        </div>
      </header>
      {children}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto grid max-w-md grid-cols-4">
          {tabs.map(({ href, label, Icon }) => {
            const actif = href === '/' ? path === '/' : path.startsWith(href)
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center gap-1 py-3 text-sm font-bold ${actif ? 'text-g' : 'text-stone-400'}`}
              >
                <span className={`rounded-full px-5 py-1 ${actif ? 'bg-g/15' : ''}`}>
                  <Icon size={26} />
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