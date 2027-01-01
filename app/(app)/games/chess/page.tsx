'use client'

import { useEffect, useRef, useState } from 'react'
import { Chess, type Square, type Move } from 'chess.js'

type Side = 'w' | 'b'

const GLYPH: Record<string, string> = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' }
const VALUE: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }
const FILES = 'abcdefgh'
// [light square, dark square]
const THEMES: Record<string, [string, string]> = {
  Purple: ['#d9d2ee', '#5b4a8a'],
  Wood: ['#f0d9b5', '#b58863'],
  Green: ['#eeeed2', '#769656'],
  Ocean: ['#dee3e6', '#4b7399'],
  'Black & White': ['#f5f5f5', '#525252'],
}

// Positive means good for White
const evaluate = (g: Chess) =>
  g.board().reduce(
    (sum, row, y) =>
      sum +
      row.reduce((s, p, x) => {
        if (!p) return s
        const center = p.type === 'k' ? 0 : 14 - 2 * (Math.abs(x - 3.5) + Math.abs(y - 3.5))
        return s + (VALUE[p.type] + center) * (p.color === 'w' ? 1 : -1)
      }, 0),
    0,
  )

const ordered = (g: Chess) =>
  g.moves({ verbose: true }).sort((a, b) => (b.captured ? VALUE[b.captured] : 0) - (a.captured ? VALUE[a.captured] : 0))

function search(g: Chess, depth: number, alpha: number, beta: number): number {
  const moves = ordered(g)
  const white = g.turn() === 'w'
  if (!moves.length) return g.inCheck() ? (white ? -1 : 1) * (100000 + depth) : 0
  if (depth === 0) return evaluate(g)
  let best = white ? -Infinity : Infinity
  for (const m of moves) {
    g.move(m)
    const score = search(g, depth - 1, alpha, beta)
    g.undo()
    if (white) { best = Math.max(best, score); alpha = Math.max(alpha, score) }
    else { best = Math.min(best, score); beta = Math.min(beta, score) }
    if (beta <= alpha) break
  }
  return best
}

function bestMove(real: Chess, depth: number): Move {
  const g = new Chess(real.fen())
  const white = g.turn() === 'w'
  let best: Move[] = []
  let top = -Infinity
  for (const m of ordered(g)) {
    g.move(m)
    const raw = white
      ? search(g, depth - 1, top - 1, Infinity)
      : search(g, depth - 1, -Infinity, 1 - top)
    g.undo()
    const score = (white ? raw : -raw) + (depth === 1 ? Math.random() * 120 : 0)
    if (score > top) { top = score; best = [m] }
    else if (score === top) best.push(m)
  }
  return best[Math.floor(Math.random() * best.length)]
}

export default function ChessPage() {
  const game = useRef(new Chess())
  const audio = useRef<AudioContext | null>(null)
  const [fen, setFen] = useState(() => new Chess().fen())
  const [selected, setSelected] = useState<Square | null>(null)
  const [promo, setPromo] = useState<{ from: string; to: string } | null>(null)
  const [vsAI, setVsAI] = useState(true)
  const [human, setHuman] = useState<Side>('w')
  const [flipped, setFlipped] = useState(false)
  const [depth, setDepth] = useState(2)
  const [theme, setTheme] = useState('Purple')

  const g = game.current
  const history = g.history({ verbose: true })
  const last = history[history.length - 1]
  const thinking = vsAI && g.turn() !== human && !g.isGameOver()
  const targets = selected ? g.moves({ square: selected, verbose: true }) : []

  useEffect(() => {
    try {
      const saved = localStorage.getItem('lifeos-chess-theme')
      if (saved && THEMES[saved]) setTheme(saved)
    } catch {}
    return () => { audio.current?.close(); audio.current = null }
  }, [])

  const sound = (freq: number) => {
    const ctx = audio.current
    if (!ctx) return
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.12, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.12)
  }

  const refresh = () => {
    setSelected(null)
    setPromo(null)
    setFen(game.current.fen())
  }

  const apply = (from: string, to: string, promotion = 'q') => {
    const m = game.current.move({ from, to, promotion })
    sound(game.current.inCheck() ? 880 : m.captured ? 220 : 440)
    refresh()
  }

  useEffect(() => {
    if (!vsAI || game.current.turn() === human || game.current.isGameOver()) return
    const timer = setTimeout(() => {
      const m = bestMove(game.current, depth)
      apply(m.from, m.to, m.promotion)
    }, 350)
    return () => clearTimeout(timer)
  }, [fen, vsAI, human, depth])

  const tap = (sq: Square) => {
    try { audio.current ??= new AudioContext() } catch {}
    if (thinking || promo || g.isGameOver()) return
    const move = targets.find((m) => m.to === sq)
    if (selected && move) {
      if (move.promotion) return setPromo({ from: selected, to: sq })
      return apply(selected, sq)
    }
    setSelected(g.get(sq)?.color === g.turn() ? sq : null)
  }

  const reset = () => {
    game.current = new Chess()
    refresh()
  }

  const playAs = (side: Side) => {
    setHuman(side)
    setFlipped(side === 'b')
    reset()
  }

  const undo = () => {
    game.current.undo()
    if (vsAI && game.current.turn() !== human) game.current.undo()
    refresh()
  }

  const colorName = (c: Side) => (c === 'w' ? 'White' : 'Black')
  const status = g.isCheckmate()
    ? `Checkmate! ${colorName(g.turn() === 'w' ? 'b' : 'w')} wins`
    : g.isStalemate() ? 'Draw by stalemate'
    : g.isThreefoldRepetition() ? 'Draw by repetition'
    : g.isInsufficientMaterial() ? 'Draw, not enough pieces'
    : g.isDraw() ? 'Draw'
    : thinking ? 'Computer is thinking...'
    : `${colorName(g.turn())} to move${g.inCheck() ? ' (check)' : ''}`

  const piece = (type: string, color: Side) => (
    <span style={{ color: color === 'w' ? '#fff' : '#111', textShadow: color === 'w' ? '0 0 2px #000, 0 0 2px #000' : '0 0 1px #fff' }}>
      {GLYPH[type] + '\uFE0E'}
    </span>
  )

  const taken = (by: Side) => (
    <div className="h-7 flex flex-wrap text-xl leading-7" aria-label={`Captured by ${colorName(by)}`}>
      {history.filter((m) => m.color === by && m.captured).map((m, i) => (
        <span key={i}>{piece(m.captured!, by === 'w' ? 'b' : 'w')}</span>
      ))}
    </div>
  )

  const squares = g.board().flatMap((row, y) =>
    row.map((p, x) => ({ p, x, y, sq: `${FILES[x]}${8 - y}` as Square })),
  )
  if (flipped) squares.reverse()

  const btn = 'rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-gray-200 hover:border-purple-500/50 disabled:opacity-40'
  const [light, dark] = THEMES[theme]

  return (
    <div className="max-w-md mx-auto flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-white">Chess</h1>
        <a href="/games/chess/online" className="rounded-xl bg-purple-500/20 border border-purple-500/40 px-4 py-2 text-sm text-purple-300 hover:bg-purple-500/30 transition">
          Play Online
        </a>
      </div>
      <p className="text-purple-300 font-semibold" aria-live="polite">{status}</p>
      {taken(flipped ? 'w' : 'b')}

      <div className="relative">
        <div className="grid grid-cols-8 w-full overflow-hidden rounded-xl [container-type:inline-size]">
          {squares.map(({ p, x, y, sq }) => {
            const checked = p?.type === 'k' && p.color === g.turn() && g.inCheck()
            const marked = last && (last.from === sq || last.to === sq)
            const bg = checked ? '#ef4444' : selected === sq ? '#a855f7' : marked ? '#cdd26a' : (x + y) % 2 ? dark : light
            const target = targets.some((m) => m.to === sq)
            return (
              <button
                key={sq}
                aria-label={`${sq} ${p ? `${colorName(p.color)} ${p.type}` : 'empty'}`}
                onClick={() => tap(sq)}
                className="relative flex items-center justify-center text-[9.5cqw] leading-none aspect-square"
                style={{ background: bg }}
              >
                {p && piece(p.type, p.color)}
                {target && (
                  <span className={`absolute rounded-full ${p ? 'inset-1 border-4 border-emerald-500/80' : 'w-1/4 h-1/4 bg-emerald-500/80'}`} />
                )}
              </button>
            )
          })}
        </div>
        {promo && (
          <div className="absolute inset-0 flex items-center justify-center gap-3 rounded-xl bg-black/75">
            {['q', 'r', 'b', 'n'].map((t) => (
              <button key={t} aria-label={`Promote to ${t}`} className="w-16 h-16 rounded-xl bg-purple-600 text-4xl" onClick={() => apply(promo.from, promo.to, t)}>
                {piece(t, g.turn())}
              </button>
            ))}
          </div>
        )}
      </div>
      {taken(flipped ? 'b' : 'w')}

      <div className="flex flex-wrap gap-2">
        <button className={btn} onClick={reset}>New game</button>
        <button className={btn} onClick={undo} disabled={history.length <= (vsAI && human === 'b' ? 1 : 0)}>Undo</button>
        <button className={btn} onClick={() => setFlipped(!flipped)}>Flip board</button>
        <button className={btn} onClick={() => { setVsAI(!vsAI); reset() }}>{vsAI ? 'Vs computer' : '2 players'}</button>
        {vsAI && (
          <>
            <button className={btn} onClick={() => playAs(human === 'w' ? 'b' : 'w')}>You play {colorName(human)}</button>
            <select className={btn} value={depth} onChange={(e) => setDepth(Number(e.target.value))} aria-label="Difficulty">
              <option value={1} className="text-black">Easy</option>
              <option value={2} className="text-black">Medium</option>
              <option value={3} className="text-black">Hard</option>
            </select>
          </>
        )}
        <select
          className={btn}
          value={theme}
          aria-label="Board theme"
          onChange={(e) => {
            setTheme(e.target.value)
            try { localStorage.setItem('lifeos-chess-theme', e.target.value) } catch {}
          }}
        >
          {Object.keys(THEMES).map((t) => <option key={t} className="text-black">{t}</option>)}
        </select>
      </div>

      {history.length > 0 && (
        <p className="max-h-20 overflow-y-auto rounded-xl bg-white/5 p-3 text-sm text-gray-300">
          {history.map((m, i) => `${i % 2 === 0 ? `${i / 2 + 1}. ` : ''}${m.san}`).join(' ')}
        </p>
      )}
    </div>
  )
}