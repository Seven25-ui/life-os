import Link from 'next/link'

const games = [
  { href: '/games/tetris', icon: '🧱', name: 'Tetris', info: 'Stack blocks, build combos, beat your best score.' },
  { href: '/games/chess', icon: '♟️', name: 'Chess', info: 'Play the computer or a friend.' },
]

export default function GamesPage() {
  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold text-white mb-4">Games</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {games.map((g) => (
          <Link
            key={g.href}
            href={g.href}
            className="rounded-2xl border border-white/10 bg-white/5 p-5 hover:border-purple-500/60 transition"
          >
            <span className="text-5xl">{g.icon}</span>
            <h2 className="mt-3 text-xl font-semibold text-white">{g.name}</h2>
            <p className="text-sm text-gray-400">{g.info}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}