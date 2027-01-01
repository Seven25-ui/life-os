'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function GamesLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  return (
    <>
      {pathname !== '/games' && (
        <Link
          href="/games"
          className="inline-block mb-3 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-gray-200 hover:border-purple-500/50"
        >
          &larr; Back to Games
        </Link>
      )}
      {children}
    </>
  )
}
