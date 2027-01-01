'use client'

import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { Pause, Play, RotateCcw, Volume2, VolumeX, Music } from 'lucide-react'

const COLS = 10
const ROWS = 20
const S = 30
const LOCK_MS = 450
const CLEAR_MS = 220
const BEST_KEY = 'lifeos-tetris-best'

const SHAPES = [
  [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
  [[1, 1], [1, 1]],
  [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
  [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
  [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
  [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
  [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
]
const COLORS = ['#22d3ee', '#facc15', '#c084fc', '#4ade80', '#fb7185', '#60a5fa', '#fb923c']

type Piece = { type: number; shape: number[][]; x: number; y: number }
type Particle = { x: number; y: number; vx: number; vy: number; life: number; color: string }
type Status = 'ready' | 'playing' | 'paused' | 'over'

const emptyRow = () => Array<number>(COLS).fill(0)
const spawn = (type: number): Piece => ({
  type,
  shape: SHAPES[type],
  x: Math.floor((COLS - SHAPES[type][0].length) / 2),
  y: type === 0 ? -1 : 0,
})
const rotateCW = (m: number[][]) => m[0].map((_, i) => m.map((r) => r[i]).reverse())

const freshGame = () => ({
  board: Array.from({ length: ROWS }, emptyRow),
  piece: null as Piece | null,
  queue: [] as number[],
  bag: [] as number[],
  hold: null as number | null,
  canHold: true,
  score: 0,
  lines: 0,
  level: 1,
  combo: -1,
  b2b: false,
  fall: 0,
  lock: 0,
  resets: 0,
  clearing: [] as number[],
  clearT: 0,
  shake: 0,
  popup: '',
  popupT: 0,
  particles: [] as Particle[],
  status: 'ready' as Status,
  best: 0,
  newBest: false,
})
type Game = ReturnType<typeof freshGame>

const snapshot = (g: Game) => ({
  score: g.score, lines: g.lines, level: g.level, best: g.best, newBest: g.newBest,
  status: g.status, hold: g.hold, queue: g.queue.slice(0, 3),
})

const hits = (g: Game, p: Piece) =>
  p.shape.some((row, y) =>
    row.some((c, x) => {
      if (!c) return false
      const bx = p.x + x
      const by = p.y + y
      return bx < 0 || bx >= COLS || by >= ROWS || (by >= 0 && g.board[by][bx] !== 0)
    }),
  )

function Mini({ type }: { type: number | null }) {
  const rows = type === null ? [] : SHAPES[type].filter((r) => r.some(Boolean))
  return (
    <div className="h-8 min-w-10 flex flex-col items-center justify-center">
      {rows.map((r, i) => (
        <div key={i} className="flex">
          {r.map((c, j) => (
            <span key={j} className="w-2.5 h-2.5" style={{ background: c ? COLORS[type!] : 'transparent' }} />
          ))}
        </div>
      ))}
    </div>
  )
}

export default function TetrisPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const game = useRef<Game>(freshGame())
  const audio = useRef<AudioContext | null>(null)
  const sfxOn = useRef(true)
  const musicOn = useRef(true)
  const [hud, setHud] = useState(() => snapshot(freshGame()))
  const [sfx, setSfx] = useState(true)
  const [music, setMusic] = useState(true)

  const sync = useCallback(() => setHud(snapshot(game.current)), [])

  const tone = useCallback((freq: number, dur = 0.08, delay = 0, vol = 0.08, type: OscillatorType = 'square') => {
    const ctx = audio.current
    if (!ctx) return
    const t = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.value = freq
    gain.gain.setValueAtTime(vol, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(t)
    osc.stop(t + dur)
  }, [])

  const beep = useCallback((notes: number[], dur = 0.08) => {
    if (sfxOn.current) notes.forEach((f, i) => tone(f, dur, i * 0.06))
  }, [tone])

  const saveBest = (g: Game) => {
    if (g.score <= g.best) return
    g.best = g.score
    g.newBest = true
    try { localStorage.setItem(BEST_KEY, String(g.best)) } catch {}
  }

  const nextType = (g: Game) => {
    // 7-bag: every shape appears once per 7 pieces
    while (g.queue.length < 4) {
      if (!g.bag.length) g.bag = [0, 1, 2, 3, 4, 5, 6].sort(() => Math.random() - 0.5)
      g.queue.push(g.bag.pop()!)
    }
    return g.queue.shift()!
  }

  const place = (g: Game, type: number) => {
    g.piece = spawn(type)
    g.fall = g.lock = g.resets = 0
    if (hits(g, g.piece)) {
      g.status = 'over'
      saveBest(g)
      beep([400, 300, 200, 130], 0.25)
    }
  }

  const lockPiece = () => {
    const g = game.current
    const p = g.piece!
    let above = false
    p.shape.forEach((row, y) =>
      row.forEach((c, x) => {
        if (!c) return
        if (p.y + y < 0) above = true
        else g.board[p.y + y][p.x + x] = p.type + 1
      }),
    )
    g.piece = null
    g.canHold = true
    if (above) {
      g.status = 'over'
      saveBest(g)
      sync()
      return
    }
    const full = g.board.map((r, i) => (r.every(Boolean) ? i : -1)).filter((i) => i >= 0)
    if (!full.length) {
      g.combo = -1
      beep([160])
      place(g, nextType(g))
    } else {
      const n = full.length
      g.combo++
      const bonus = n === 4 && g.b2b
      let pts = [0, 100, 300, 500, 800][n] * g.level
      if (bonus) pts = Math.floor(pts * 1.5)
      pts += g.combo * 50 * g.level
      g.b2b = n === 4
      g.score += pts
      g.popup = `${bonus ? 'Back-to-back ' : ''}${['', 'Single', 'Double', 'Triple', 'Tetris!'][n]}${g.combo > 0 ? ` x${g.combo + 1}` : ''}  +${pts}`
      g.popupT = 1100
      g.shake = n * 3
      g.clearing = full
      g.clearT = CLEAR_MS
      full.forEach((row) =>
        g.board[row].forEach((c, x) => {
          for (let i = 0; i < 3; i++)
            g.particles.push({
              x: x * S + S / 2, y: row * S + S / 2,
              vx: (Math.random() - 0.5) * 9, vy: (Math.random() - 0.8) * 8,
              life: 1, color: COLORS[c - 1],
            })
        }),
      )
      // pitch climbs with the combo
      const base = 440 * Math.pow(1.12, Math.min(g.combo, 8))
      beep(n === 4 ? [base, base * 1.25, base * 1.5, base * 2] : [base, base * 1.25, base * 1.5], 0.12)
    }
    saveBest(g)
    sync()
  }

  const finishClear = (g: Game) => {
    const kept = g.board.filter((_, i) => !g.clearing.includes(i))
    while (kept.length < ROWS) kept.unshift(emptyRow())
    g.board = kept
    g.lines += g.clearing.length
    g.clearing = []
    const level = Math.floor(g.lines / 10) + 1
    if (level > g.level) {
      g.level = level
      g.popup = `Level ${level}`
      g.popupT = 1200
      beep([523, 659, 784, 1046], 0.15)
    }
    place(g, nextType(g))
    sync()
  }

  const active = () => {
    const g = game.current
    return g.status === 'playing' && g.piece ? g : null
  }

  const tryMove = (next: Piece) => {
    const g = active()
    if (!g || hits(g, next)) return false
    g.piece = next
    if (g.resets < 15) { g.lock = 0; g.resets++ }
    return true
  }

  const move = (dx: number) => {
    const p = game.current.piece
    if (p && tryMove({ ...p, x: p.x + dx })) beep([240], 0.03)
  }

  const rotate = () => {
    const p = game.current.piece
    if (!p) return
    const shape = rotateCW(p.shape)
    // wall kicks: try nearby positions before giving up
    for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0]]) {
      if (tryMove({ ...p, shape, x: p.x + dx, y: p.y + dy })) return beep([600], 0.04)
    }
  }

  const softDrop = () => {
    const g = active()
    if (!g) return
    const next = { ...g.piece!, y: g.piece!.y + 1 }
    if (!hits(g, next)) { g.piece = next; g.score++; g.fall = 0; sync() }
  }

  const hardDrop = () => {
    const g = active()
    if (!g) return
    const p = { ...g.piece! }
    while (!hits(g, { ...p, y: p.y + 1 })) { p.y++; g.score += 2 }
    g.piece = p
    g.shake = 3
    lockPiece()
  }

  const hold = () => {
    const g = active()
    if (!g || !g.canHold) return
    const current = g.piece!.type
    const swap = g.hold
    g.hold = current
    g.canHold = false
    place(g, swap ?? nextType(g))
    beep([350, 500], 0.05)
    sync()
  }

  const startAudio = () => {
    try {
      audio.current ??= new AudioContext()
      audio.current.resume()
    } catch {}
  }

  const start = () => {
    startAudio()
    const best = game.current.best
    const g = (game.current = freshGame())
    g.best = best
    g.status = 'playing'
    place(g, nextType(g))
    sync()
  }

  const togglePause = () => {
    const g = game.current
    if (g.status === 'playing') g.status = 'paused'
    else if (g.status === 'paused') { startAudio(); g.status = 'playing' }
    sync()
  }

  const draw = () => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    const g = game.current
    ctx.save()
    ctx.fillStyle = '#0b0a18'
    ctx.fillRect(0, 0, COLS * S, ROWS * S)
    if (g.shake > 0.3) ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake)
    ctx.strokeStyle = 'rgba(255,255,255,0.04)'
    for (let x = 0; x <= COLS; x++) ctx.strokeRect(x * S, 0, 0, ROWS * S)
    for (let y = 0; y <= ROWS; y++) ctx.strokeRect(0, y * S, COLS * S, 0)

    const block = (x: number, y: number, color: string, ghost = false) => {
      if (ghost) {
        ctx.strokeStyle = color
        ctx.globalAlpha = 0.45
        ctx.lineWidth = 2
        ctx.strokeRect(x * S + 3, y * S + 3, S - 6, S - 6)
        ctx.globalAlpha = 1
        return
      }
      ctx.fillStyle = color
      ctx.fillRect(x * S + 1, y * S + 1, S - 2, S - 2)
      ctx.fillStyle = 'rgba(255,255,255,0.35)'
      ctx.fillRect(x * S + 3, y * S + 3, S - 6, 4)
      ctx.fillStyle = 'rgba(0,0,0,0.25)'
      ctx.fillRect(x * S + 3, y * S + S - 7, S - 6, 4)
    }
    const drawPiece = (p: Piece, ghost = false) =>
      p.shape.forEach((row, y) => row.forEach((c, x) => c && block(p.x + x, p.y + y, COLORS[p.type], ghost)))

    g.board.forEach((row, y) =>
      row.forEach((c, x) => c && block(x, y, g.clearing.includes(y) ? '#ffffff' : COLORS[c - 1])),
    )
    if (g.piece) {
      const ghost = { ...g.piece }
      while (!hits(g, { ...ghost, y: ghost.y + 1 })) ghost.y++
      drawPiece(ghost, true)
      drawPiece(g.piece)
    }
    g.particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life)
      ctx.fillStyle = p.color
      ctx.fillRect(p.x, p.y, 5, 5)
    })
    ctx.globalAlpha = 1
    if (g.popupT > 0) {
      ctx.font = 'bold 20px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillStyle = '#fde68a'
      ctx.fillText(g.popup, (COLS * S) / 2, 150 + g.popupT / 30, COLS * S - 16)
    }
    ctx.restore()
  }

  // Keep the loop and listeners on the latest functions
  const tick = (dt: number) => {
    const g = game.current
    if (g.status === 'playing') {
      if (g.clearing.length) {
        g.clearT -= dt
        if (g.clearT <= 0) finishClear(g)
      } else if (g.piece) {
        const down = { ...g.piece, y: g.piece.y + 1 }
        if (hits(g, down)) {
          g.lock += dt
          if (g.lock >= LOCK_MS) lockPiece()
        } else {
          g.fall += dt
          if (g.fall >= Math.max(60, 800 * Math.pow(0.85, g.level - 1))) { g.piece = down; g.fall = 0 }
        }
      }
    }
    if (g.status !== 'paused') {
      g.shake *= 0.85
      g.popupT -= dt
      g.particles = g.particles.filter((p) => p.life > 0)
      g.particles.forEach((p) => { p.x += p.vx; p.y += p.vy; p.vy += 0.35; p.life -= 0.03 })
    }
    draw()
  }

  const onKey = (e: KeyboardEvent) => {
    const g = game.current
    const k = e.key.toLowerCase()
    if (k === 'p' || k === 'escape') return togglePause()
    if (g.status !== 'playing') return
    const map: Record<string, () => void> = {
      arrowleft: () => move(-1), arrowright: () => move(1), arrowdown: softDrop,
      arrowup: rotate, ' ': hardDrop, c: hold,
    }
    if (map[k]) {
      e.preventDefault()
      if (e.repeat && (k === ' ' || k === 'arrowup')) return
      map[k]()
    }
  }

  const api = useRef({ tick, onKey })
  useEffect(() => { api.current = { tick, onKey } })

  useEffect(() => {
    try { game.current.best = Number(localStorage.getItem(BEST_KEY)) || 0 } catch {}
    sync()
    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      api.current.tick(Math.min(50, now - last))
      last = now
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    const key = (e: KeyboardEvent) => api.current.onKey(e)
    const hidden = () => {
      if (document.hidden && game.current.status === 'playing') { game.current.status = 'paused'; sync() }
    }
    window.addEventListener('keydown', key)
    document.addEventListener('visibilitychange', hidden)

    const bass = [110, 110, 165, 110, 131, 131, 147, 165]
    let step = 0
    const beat = setInterval(() => {
      if (musicOn.current && game.current.status === 'playing') tone(bass[step++ % 8], 0.18, 0, 0.05, 'triangle')
    }, 220)

    return () => {
      cancelAnimationFrame(raf)
      clearInterval(beat)
      window.removeEventListener('keydown', key)
      document.removeEventListener('visibilitychange', hidden)
      audio.current?.close()
      audio.current = null
    }
  }, [sync, tone])

  // Hold a touch button to repeat
  const timers = useRef<{ d?: ReturnType<typeof setTimeout>; r?: ReturnType<typeof setInterval> }>({})
  const stop = () => { clearTimeout(timers.current.d); clearInterval(timers.current.r) }
  useEffect(() => stop, [])
  const press = (fn: () => void, repeat = false) => ({
    onPointerDown: () => {
      stop()
      fn()
      if (repeat) timers.current.d = setTimeout(() => { timers.current.r = setInterval(() => api.current.onKey(new KeyboardEvent('keydown', { key: repeatKey(fn) })), 60) }, 170)
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
  })
  const repeatKey = (fn: () => void) => (fn === left ? 'ArrowLeft' : fn === right ? 'ArrowRight' : 'ArrowDown')
  const left = () => move(-1)
  const right = () => move(1)

  const swipe = useRef<{ x: number; y: number; lastX: number; moved: boolean } | null>(null)
  const swipeStart = (e: RPointerEvent) => {
    if (e.pointerType !== 'mouse') swipe.current = { x: e.clientX, y: e.clientY, lastX: e.clientX, moved: false }
  }
  const swipeMove = (e: RPointerEvent) => {
    const s = swipe.current
    if (!s || Math.abs(e.clientX - s.lastX) < 26) return
    move(e.clientX > s.lastX ? 1 : -1)
    s.lastX = e.clientX
    s.moved = true
  }
  const swipeEnd = (e: RPointerEvent) => {
    const s = swipe.current
    swipe.current = null
    if (!s || s.moved) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) rotate()
    else if (Math.abs(dy) > 50) (dy > 0 ? hardDrop : hold)()
  }

  const btn = 'h-14 rounded-2xl border border-white/10 bg-white/5 text-white text-lg font-bold select-none touch-none active:scale-95'
  const chip = 'flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-gray-300'
  const playing = hud.status === 'playing' || hud.status === 'paused'

  return (
    <div className="max-w-md mx-auto flex flex-col gap-3 select-none">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-4xl font-black text-white tabular-nums">{hud.score.toLocaleString()}</p>
          <p className="text-sm text-gray-400">Best {hud.best.toLocaleString()}</p>
        </div>
        <div className="flex gap-2">
          <button className={chip} aria-label="Toggle music" onClick={(e) => { musicOn.current = !music; setMusic(!music); e.currentTarget.blur() }}>
            <Music size={14} className={music ? 'text-purple-300' : 'opacity-30'} />
          </button>
          <button className={chip} aria-label="Toggle sound" onClick={(e) => { sfxOn.current = !sfx; setSfx(!sfx); e.currentTarget.blur() }}>
            {sfx ? <Volume2 size={14} /> : <VolumeX size={14} />}
          </button>
          <button className={chip} aria-label="Pause" disabled={!playing} onClick={(e) => { togglePause(); e.currentTarget.blur() }}>
            {hud.status === 'paused' ? <Play size={14} /> : <Pause size={14} />}
          </button>
        </div>
      </div>

      <div>
        <div className="flex justify-between text-xs text-gray-400 mb-1">
          <span>Level {hud.level}</span>
          <span>{10 - (hud.lines % 10)} lines to level {hud.level + 1}</span>
        </div>
        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all" style={{ width: `${(hud.lines % 10) * 10}%` }} />
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-gray-400">
        <button className={chip} onClick={(e) => { hold(); e.currentTarget.blur() }}>Hold <Mini type={hud.hold} /></button>
        <div className="flex items-center gap-2">Next {hud.queue.map((t, i) => <Mini key={i} type={t} />)}</div>
      </div>

      <div className="relative self-center">
        <canvas
          ref={canvasRef}
          width={COLS * S}
          height={ROWS * S}
          onPointerDown={swipeStart}
          onPointerMove={swipeMove}
          onPointerUp={swipeEnd}
          onPointerCancel={() => { swipe.current = null }}
          className="block rounded-xl border border-purple-500/40 touch-none aspect-[1/2] h-[calc(100dvh-340px)] min-h-[300px] max-h-[600px]"
        />
        {hud.status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-xl bg-black/80 text-center p-4">
            <p className="text-2xl font-bold text-white">
              {hud.status === 'ready' ? 'Tetris' : hud.status === 'paused' ? 'Paused' : hud.newBest ? 'New best!' : 'Game over'}
            </p>
            {hud.status === 'over' && <p className="text-gray-300">{hud.score.toLocaleString()} points, {hud.lines} lines</p>}
            <button
              onClick={(e) => { e.currentTarget.blur(); if (hud.status === 'paused') togglePause(); else start() }}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 to-pink-600 px-6 py-3 font-semibold text-white"
            >
              {hud.status === 'over' ? <RotateCcw size={16} /> : <Play size={16} />}
              {hud.status === 'ready' ? 'Start game' : hud.status === 'paused' ? 'Resume' : 'Play again'}
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-5 gap-2 md:pointer-fine:hidden">
        <button aria-label="Move left" className={btn} {...press(left, true)}>←</button>
        <button aria-label="Move right" className={btn} {...press(right, true)}>→</button>
        <button aria-label="Rotate" className={btn} {...press(rotate)}>↻</button>
        <button aria-label="Soft drop" className={btn} {...press(softDrop, true)}>↓</button>
        <button aria-label="Hard drop" className={`${btn} !text-sm !bg-pink-500/30`} {...press(hardDrop)}>Drop</button>
      </div>

      <p className="hidden md:block text-center text-xs text-gray-500">
        Arrows to move and rotate, Space to drop, C to hold, P to pause
      </p>
    </div>
  )
}