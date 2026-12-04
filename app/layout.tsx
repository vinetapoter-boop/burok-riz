import './globals.css'
import type { Metadata, Viewport } from 'next'
import Shell from '@/components/Shell'

export const metadata: Metadata = {
  title: 'BUROK RIZ par CASA ART S.U.A.R.L',
  description: 'Gestion du stock de riz et des membres des coopératives',
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="bg-b text-stone-900">
        <Shell>{children}</Shell>
      </body>
    </html>
  )
}