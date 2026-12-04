'use client'
import { useState } from 'react'
import { Bell, X } from 'lucide-react'
import { useNotifs, bip, debloquerSon } from '@/lib/useNotifs'

export default function Cloche() {
  const { notifs, nonLues, lueLe, marquerLues } = useNotifs()
  const [ouvert, setOuvert] = useState(false)
  const [avant, setAvant] = useState(lueLe)

  const basculer = () => {
    debloquerSon()
    const v = !ouvert
    setOuvert(v)
    if (v) {
      setAvant(lueLe)
      if (nonLues > 0) marquerLues()
    }
  }

  return (
    <div>
      <button onClick={basculer} aria-label="Notifications" className="relative rounded-full p-2 text-stone-500">
        <Bell className="h-5 w-5 md:h-6 md:w-6" />
        {nonLues > 0 && (
          <span className="absolute right-0 top-0 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {nonLues > 9 ? '9+' : nonLues}
          </span>
        )}
      </button>

      {ouvert && (
        <div className="absolute inset-x-2 top-full z-40 mt-1 max-h-[60vh] overflow-y-auto rounded-xl border-2 border-d bg-white shadow-xl md:inset-x-4">
          <div className="flex items-center justify-between border-b border-stone-100 px-3 py-2">
            <span className="text-sm font-extrabold md:text-base">Notifications</span>
            <div className="flex items-center gap-3">
              <button onClick={() => { debloquerSon(); bip() }} className="text-xs font-semibold text-g underline">
                Tester le son
              </button>
              <button onClick={() => setOuvert(false)} aria-label="Fermer" className="text-stone-500">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <ul>
            {notifs.map((n) => (
              <li
                key={n.id}
                className={`border-b border-stone-100 px-3 py-2 text-xs md:text-sm ${new Date(n.created_at) > new Date(avant) ? 'bg-d/20' : ''}`}
              >
                <div className="break-words font-semibold">{n.message}</div>
                <div className="text-[11px] text-stone-500">
                  {new Date(n.created_at).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </div>
              </li>
            ))}
            {notifs.length === 0 && <li className="px-3 py-4 text-sm text-stone-500">Aucune notification pour le moment.</li>}
          </ul>
        </div>
      )}
    </div>
  )
}