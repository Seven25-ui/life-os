'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { Gamepad2, RotateCcw, Trophy, Pause, Play, Volume2, VolumeX } from 'lucide-react'

const COLS = 10
const ROWS = 20
const BLOCK_SIZE = 30

const SHAPES = [
  [[1, 1, 1, 1]],
  [[1, 1], [1, 1]],
  [[0, 1, 0], [1, 1, 1]],
  [[0, 1, 1], [1, 1, 0]],
  [[1, 1, 0], [0, 1, 1]],
  [[1, 0, 0], [1, 1, 1]],
  [[0, 0, 1], [1, 1, 1]],
]

const COLORS = ['#06b6d4', '#eab308', '#a855f7', '#22c55e', '#ef4444', '#3b82f6', '#f97316']

type Piece = {
  shape: number[][]
  color: string
  x: number
  y: number
  type: number
}

type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  color: string
  size: number
}

type Star = {
  left: number
  top: number
  opacity: number
  delay: number
}

const createBoard = () => Array.from({ length: ROWS }, () => Array(COLS).fill(0))
const rotate = (shape: number[][]) => shape[0].map((_, i) => shape.map((row) => row[i]).reverse())
const randomPiece = (): Piece => {
  const type = Math.floor(Math.random() * SHAPES.length)
  return {
    shape: SHAPES[type],
    color: COLORS[type],
    x: Math.floor((COLS - SHAPES[type][0].length) / 2),
    y: 0,
    type,
  }
}

export default function TetrisPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [board, setBoard] = useState<number[][]>(createBoard())
  const [currentPiece, setCurrentPiece] = useState<Piece | null>(null)
  const [nextPiece, setNextPiece] = useState<Piece | null>(null)
  const [score, setScore] = useState(0)
  const [level, setLevel] = useState(1)
  const [lines, setLines] = useState(0)
  const [gameOver, setGameOver] = useState(false)
  const [paused, setPaused] = useState(false)
  const [started, setStarted] = useState(false)
  const [shake, setShake] = useState(false)
  const [flash, setFlash] = useState(false)
  const [musicOn, setMusicOn] = useState(true)
  const [soundOn, setSoundOn] = useState(true)
  const [starPositions, setStarPositions] = useState<Star[]>([])

  const gameLoopRef = useRef<NodeJS.Timeout | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const musicIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const musicStepRef = useRef(0)
  const particlesRef = useRef<Particle[]>([])

  // Generate stars client-side (no Math.random in JSX)
  useEffect(() => {
    const stars = Array.from({ length: 30 }).map(() => ({
      left: Math.random() * 100,
      top: Math.random() * 100,
      opacity: Math.random() * 0.7 + 0.2,
      delay: Math.random() * 3,
    }))
    setStarPositions(stars)
  }, [])

  const getCtx = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)()
    }
    return audioCtxRef.current
  }

  const playTone = (freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.1, slideTo?: number) => {
    if (!soundOn) return
    try {
      const ctx = getCtx()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freq, ctx.currentTime)
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration)
      gain.gain.setValueAtTime(volume, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(ctx.currentTime)
      osc.stop(ctx.currentTime + duration)
    } catch {}
  }

  const playNoise = (duration: number, volume = 0.1) => {
    if (!soundOn) return
    try {
      const ctx = getCtx()
      const bufferSize = ctx.sampleRate * duration
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1
      const noise = ctx.createBufferSource()
      noise.buffer = buffer
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(volume, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
      noise.connect(gain)
      gain.connect(ctx.destination)
      noise.start(ctx.currentTime)
    } catch {}
  }

  const playSound = (type: 'drop' | 'rotate' | 'line' | 'combo' | 'levelup' | 'gameover' | 'harddrop') => {
    if (!soundOn) return
    if (type === 'drop') playTone(180, 0.08, 'triangle', 0.15, 80)
    if (type === 'rotate') playTone(600, 0.04, 'square', 0.06)
    if (type === 'harddrop') {
      playTone(300, 0.1, 'triangle', 0.2, 60)
      playNoise(0.1, 0.15)
    }
    if (type === 'line') {
      playTone(523, 0.08, 'square', 0.15)
      setTimeout(() => playTone(659, 0.08, 'square', 0.15), 60)
      setTimeout(() => playTone(784, 0.12, 'square', 0.15), 120)
      playNoise(0.15, 0.2)
    }
    if (type === 'combo') {
      playTone(880, 0.1, 'sawtooth', 0.15)
      setTimeout(() => playTone(1046, 0.1, 'sawtooth', 0.15), 50)
      setTimeout(() => playTone(1318, 0.2, 'sawtooth', 0.15), 100)
      playNoise(0.3, 0.25)
    }
    if (type === 'levelup') {
      [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => playTone(f, 0.15, 'square', 0.15), i * 90))
      setTimeout(() => playNoise(0.4, 0.15), 500)
    }
    if (type === 'gameover') {
      playTone(400, 0.3, 'sawtooth', 0.2, 100)
      setTimeout(() => playTone(300, 0.3, 'sawtooth', 0.2, 80), 300)
      setTimeout(() => playTone(200, 0.6, 'sawtooth', 0.2, 50), 600)
    }
  }

  // EXTREME background music
  const startBgMusic = () => {
    if (!musicOn) return
    const bass = [65.41, 65.41, 98.0, 98.0, 65.41, 65.41, 110.0, 98.0]
    const lead = [523.25, 659.25, 783.99, 659.25, 523.25, 783.99, 880.0, 783.99, 659.25, 523.25, 659.25, 783.99, 880.0, 1046.5, 880.0, 783.99]
    musicIntervalRef.current = setInterval(() => {
      if (musicOn && started && !gameOver && !paused) {
        const step = musicStepRef.current
        playTone(bass[step % bass.length], 0.15, 'sawtooth', 0.08)
        playTone(lead[step % lead.length], 0.12, 'square', 0.05)
        if (step % 2 === 0) playNoise(0.05, 0.12)
        if (step % 4 === 2) playNoise(0.03, 0.08)
        musicStepRef.current++
      }
    }, 140)
  }

  const stopBgMusic = () => {
    if (musicIntervalRef.current) {
      clearInterval(musicIntervalRef.current)
      musicIntervalRef.current = null
    }
  }

  useEffect(() => {
    if (started && !gameOver && !paused && musicOn) startBgMusic()
    else stopBgMusic()
    return () => stopBgMusic()
  }, [started, gameOver, paused, musicOn])

  const spawnParticles = (rows: number[]) => {
    rows.forEach((row) => {
      for (let x = 0; x < COLS; x++) {
        const color = COLORS[board[row]?.[x] ? board[row][x] - 1 : Math.floor(Math.random() * COLORS.length)]
        for (let i = 0; i < 4; i++) {
          particlesRef.current.push({
            x: x * BLOCK_SIZE + BLOCK_SIZE / 2,
            y: row * BLOCK_SIZE + BLOCK_SIZE / 2,
            vx: (Math.random() - 0.5) * 8,
            vy: (Math.random() - 0.5) * 8,
            life: 1,
            color,
            size: Math.random() * 4 + 2,
          })
        }
      }
    })
  }

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#0a0a12'
    ctx.fillRect(0, 0, COLS * BLOCK_SIZE, ROWS * BLOCK_SIZE)

    ctx.strokeStyle = 'rgba(255,255,255,0.03)'
    ctx.lineWidth = 1
    for (let i = 0; i <= COLS; i++) {
      ctx.beginPath()
      ctx.moveTo(i * BLOCK_SIZE, 0)
      ctx.lineTo(i * BLOCK_SIZE, ROWS * BLOCK_SIZE)
      ctx.stroke()
    }
    for (let i = 0; i <= ROWS; i++) {
      ctx.beginPath()
      ctx.moveTo(0, i * BLOCK_SIZE)
      ctx.lineTo(COLS * BLOCK_SIZE, i * BLOCK_SIZE)
      ctx.stroke()
    }

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (board[y][x] !== 0) {
          ctx.fillStyle = COLORS[board[y][x] - 1]
          ctx.fillRect(x * BLOCK_SIZE + 1, y * BLOCK_SIZE + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2)
          ctx.shadowColor = COLORS[board[y][x] - 1]
          ctx.shadowBlur = 5
          ctx.fillRect(x * BLOCK_SIZE + 1, y * BLOCK_SIZE + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2)
          ctx.shadowBlur = 0
        }
      }
    }

    if (currentPiece) {
      for (let y = 0; y < currentPiece.shape.length; y++) {
        for (let x = 0; x < currentPiece.shape[y].length; x++) {
          if (currentPiece.shape[y][x]) {
            ctx.fillStyle = currentPiece.color
            ctx.fillRect(
              (currentPiece.x + x) * BLOCK_SIZE + 1,
              (currentPiece.y + y) * BLOCK_SIZE + 1,
              BLOCK_SIZE - 2,
              BLOCK_SIZE - 2
            )
            ctx.shadowColor = currentPiece.color
            ctx.shadowBlur = 12
            ctx.fillRect(
              (currentPiece.x + x) * BLOCK_SIZE + 1,
              (currentPiece.y + y) * BLOCK_SIZE + 1,
              BLOCK_SIZE - 2,
              BLOCK_SIZE - 2
            )
            ctx.shadowBlur = 0
          }
        }
      }
    }

    particlesRef.current = particlesRef.current.filter((p) => p.life > 0)
    particlesRef.current.forEach((p) => {
      p.x += p.vx
      p.y += p.vy
      p.vy += 0.3
      p.life -= 0.03
      ctx.fillStyle = p.color
      ctx.globalAlpha = p.life
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
      ctx.fill()
    })
    ctx.globalAlpha = 1
  }, [board, currentPiece])

  useEffect(() => {
    let animId: number
    const loop = () => {
      draw()
      animId = requestAnimationFrame(loop)
    }
    animId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(animId)
  }, [draw])

  const checkCollision = (piece: Piece, board: number[][]): boolean => {
    for (let y = 0; y < piece.shape.length; y++) {
      for (let x = 0; x < piece.shape[y].length; x++) {
        if (piece.shape[y][x]) {
          const boardX = piece.x + x
          const boardY = piece.y + y
          if (boardX < 0 || boardX >= COLS || boardY >= ROWS) return true
          if (boardY >= 0 && board[boardY][boardX]) return true
        }
      }
    }
    return false
  }

  const mergePiece = (board: number[][], piece: Piece): number[][] => {
    const newBoard = board.map((row) => [...row])
    for (let y = 0; y < piece.shape.length; y++) {
      for (let x = 0; x < piece.shape[y].length; x++) {
        if (piece.shape[y][x]) {
          const boardY = piece.y + y
          if (boardY >= 0) newBoard[boardY][piece.x + x] = piece.type + 1
        }
      }
    }
    return newBoard
  }

  const moveDown = useCallback(() => {
    if (!currentPiece || gameOver || paused) return
    const movedPiece = { ...currentPiece, y: currentPiece.y + 1 }
    if (!checkCollision(movedPiece, board)) {
      setCurrentPiece(movedPiece)
    } else {
      const mergedBoard = mergePiece(board, currentPiece)
      const fullRows = mergedBoard.map((row, i) => (row.every((cell) => cell !== 0) ? i : -1)).filter((i) => i !== -1)

      if (fullRows.length > 0) {
        spawnParticles(fullRows)
        setShake(true)
        setFlash(true)

        if (fullRows.length >= 3) playSound('combo')
        else playSound('line')

        setTimeout(() => {
          const newBoard = mergedBoard.filter((_, i) => !fullRows.includes(i))
          const cleared = fullRows.length
          while (newBoard.length < ROWS) newBoard.unshift(Array(COLS).fill(0))
          setBoard(newBoard)
          setShake(false)
          setFlash(false)
          setLines((l) => l + cleared)
          const points = [0, 100, 300, 500, 800][cleared] * level
          setScore((s) => s + points)
        }, 250)
      } else {
        setBoard(mergedBoard)
        playSound('drop')
      }

      const newPiece = nextPiece || randomPiece()
      const newNext = randomPiece()
      if (checkCollision(newPiece, mergedBoard)) {
        setGameOver(true)
        playSound('gameover')
        stopBgMusic()
      } else {
        setCurrentPiece(newPiece)
        setNextPiece(newNext)
      }
    }
  }, [currentPiece, board, gameOver, paused, level, nextPiece])

  const moveDownRef = useRef(moveDown)
  useEffect(() => {
    moveDownRef.current = moveDown
  }, [moveDown])

  useEffect(() => {
    if (!started || gameOver || paused) return
    const speed = Math.max(80, 800 - (level - 1) * 80)
    gameLoopRef.current = setInterval(() => moveDownRef.current(), speed)
    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current)
    }
  }, [started, gameOver, paused, level])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (!started || gameOver || paused || !currentPiece) return
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        const moved = { ...currentPiece, x: currentPiece.x - 1 }
        if (!checkCollision(moved, board)) setCurrentPiece(moved)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        const moved = { ...currentPiece, x: currentPiece.x + 1 }
        if (!checkCollision(moved, board)) setCurrentPiece(moved)
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        moveDown()
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        const rotated = { ...currentPiece, shape: rotate(currentPiece.shape) }
        if (!checkCollision(rotated, board)) {
          setCurrentPiece(rotated)
          playSound('rotate')
        }
      } else if (e.key === ' ') {
        e.preventDefault()
        let moved = { ...currentPiece }
        while (!checkCollision({ ...moved, y: moved.y + 1 }, board)) {
          moved = { ...moved, y: moved.y + 1 }
        }
        setCurrentPiece(moved)
        playSound('harddrop')
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [started, gameOver, paused, currentPiece, board, moveDown])

  // Touch handlers
  const touchMoveLeft = () => {
    if (!currentPiece || gameOver || paused) return
    const moved = { ...currentPiece, x: currentPiece.x - 1 }
    if (!checkCollision(moved, board)) setCurrentPiece(moved)
  }

  const touchMoveRight = () => {
    if (!currentPiece || gameOver || paused) return
    const moved = { ...currentPiece, x: currentPiece.x + 1 }
    if (!checkCollision(moved, board)) setCurrentPiece(moved)
  }

  const touchMoveDown = () => {
    if (!currentPiece || gameOver || paused) return
    moveDown()
  }

  const touchRotate = () => {
    if (!currentPiece || gameOver || paused) return
    const rotated = { ...currentPiece, shape: rotate(currentPiece.shape) }
    if (!checkCollision(rotated, board)) {
      setCurrentPiece(rotated)
      playSound('rotate')
    }
  }

  const touchHardDrop = () => {
    if (!currentPiece || gameOver || paused) return
    let moved = { ...currentPiece }
    while (!checkCollision({ ...moved, y: moved.y + 1 }, board)) {
      moved = { ...moved, y: moved.y + 1 }
    }
    setCurrentPiece(moved)
    playSound('harddrop')
  }

  // Keep the latest handlers so held buttons never use an old board
  const actions = { left: touchMoveLeft, right: touchMoveRight, down: touchMoveDown, rotate: touchRotate, drop: touchHardDrop }
  const actionsRef = useRef(actions)
  useEffect(() => {
    actionsRef.current = actions
  })

  const holdDelayRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const holdRepeatRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const stopHold = useCallback(() => {
    if (holdDelayRef.current) clearTimeout(holdDelayRef.current)
    if (holdRepeatRef.current) clearInterval(holdRepeatRef.current)
  }, [])
  useEffect(() => stopHold, [stopHold])

  const press = (name: keyof typeof actions, repeat = false) => ({
    onPointerDown: () => {
      stopHold()
      actionsRef.current[name]()
      if (repeat) {
        holdDelayRef.current = setTimeout(() => {
          holdRepeatRef.current = setInterval(() => actionsRef.current[name](), 70)
        }, 180)
      }
    },
    onPointerUp: stopHold,
    onPointerLeave: stopHold,
    onPointerCancel: stopHold,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    // keyboard activation only; touches are handled on pointer down
    onClick: (e: React.MouseEvent) => { if (e.detail === 0) actionsRef.current[name]() },
  })

  const swipeRef = useRef<{ x: number; y: number; lastX: number; moved: boolean } | null>(null)
  const swipeStart = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') return
    swipeRef.current = { x: e.clientX, y: e.clientY, lastX: e.clientX, moved: false }
  }
  const swipeMove = (e: React.PointerEvent) => {
    const sw = swipeRef.current
    if (!sw) return
    const dx = e.clientX - sw.lastX
    if (Math.abs(dx) < 28) return
    actionsRef.current[dx > 0 ? 'right' : 'left']()
    sw.lastX = e.clientX
    sw.moved = true
  }
  const swipeEnd = (e: React.PointerEvent) => {
    const sw = swipeRef.current
    swipeRef.current = null
    if (!sw || sw.moved) return
    const dx = e.clientX - sw.x
    const dy = e.clientY - sw.y
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) actionsRef.current.rotate()
    else if (dy > 60 && dy > Math.abs(dx)) actionsRef.current.drop()
  }

  const startGame = () => {
    setBoard(createBoard())
    setCurrentPiece(randomPiece())
    setNextPiece(randomPiece())
    setScore(0)
    setLines(0)
    setLevel(1)
    setGameOver(false)
    setPaused(false)
    setStarted(true)
    particlesRef.current = []
    musicStepRef.current = 0
  }

  useEffect(() => {
    const newLevel = Math.floor(lines / 10) + 1
    if (newLevel !== level) {
      setLevel(newLevel)
      playSound('levelup')
    }
  }, [lines, level])

  return (
    <div className="max-w-5xl mx-auto relative">
      {/* 2D Mountain Background */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <svg
          className="absolute bottom-0 left-0 w-full h-[60vh]"
          viewBox="0 0 1440 600"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="mount1" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#0f0f17" />
            </linearGradient>
            <linearGradient id="mount2" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#312e81" />
              <stop offset="100%" stopColor="#0f0f17" />
            </linearGradient>
            <linearGradient id="mount3" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#4c1d95" />
              <stop offset="100%" stopColor="#0f0f17" />
            </linearGradient>
          </defs>
          <path d="M0,600 L0,400 Q120,350 240,380 Q360,410 480,370 Q600,330 720,360 Q840,390 960,350 Q1080,310 1200,340 Q1320,370 1440,350 L1440,600 Z" fill="url(#mount1)" opacity="0.7" />
          <path d="M0,600 L0,450 Q150,380 300,420 Q450,460 600,400 Q750,340 900,390 Q1050,440 1200,380 Q1350,320 1440,370 L1440,600 Z" fill="url(#mount2)" opacity="0.6" />
          <path d="M0,600 L0,500 Q200,440 400,480 Q600,520 800,460 Q1000,400 1200,450 Q1350,490 1440,470 L1440,600 Z" fill="url(#mount3)" opacity="0.5" />
        </svg>
        <div className="absolute top-0 left-0 w-full h-1/2 overflow-hidden">
          {starPositions.map((star, i) => (
            <div
              key={i}
              className="absolute w-0.5 h-0.5 bg-white rounded-full animate-pulse"
              style={{
                left: `${star.left}%`,
                top: `${star.top}%`,
                opacity: star.opacity,
                animationDelay: `${star.delay}s`,
              }}
            />
          ))}
        </div>
      </div>

      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-3 md:mb-6">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/30 backdrop-blur">
            <Gamepad2 className="text-purple-400" size={28} />
          </div>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-purple-400 bg-clip-text text-transparent">
              Tetris
            </h1>
            <p className="hidden md:block text-gray-400 text-sm">Arrow keys to move, Up to rotate, Space for hard drop</p>
            <p className="md:hidden text-gray-400 text-sm">Swipe to move, tap to rotate, swipe down to drop</p>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-6 justify-center items-start">
          <div className="flex flex-col items-center gap-2 w-full md:w-auto">
          <div className="flex items-center gap-4 h-9 text-sm text-gray-400 md:pointer-fine:hidden">
            <span>Score <b className="text-white">{score}</b></span>
            <span>Level <b className="text-purple-400">{level}</b></span>
            <span>Lines <b className="text-blue-400">{lines}</b></span>
            {nextPiece && (
              <span className="flex items-center gap-2">
                Next
                <span aria-hidden className="flex flex-col">
                  {nextPiece.shape.map((row, i) => (
                    <span key={i} className="flex">
                      {row.map((cell, j) => (
                        <span key={j} className="w-2.5 h-2.5" style={{ backgroundColor: cell ? nextPiece.color : 'transparent' }} />
                      ))}
                    </span>
                  ))}
                </span>
              </span>
            )}
          </div>
          <div className={`relative rounded-3xl p-[1px] bg-gradient-to-br from-purple-500/40 via-pink-500/30 to-blue-500/40 ${shake ? 'animate-[shake_0.3s_ease-in-out]' : ''}`}>
            <div className="bg-[#0a0a12] rounded-3xl p-2 md:p-4">
              <canvas
                ref={canvasRef}
                width={COLS * BLOCK_SIZE}
                height={ROWS * BLOCK_SIZE}
                onPointerDown={swipeStart}
                onPointerMove={swipeMove}
                onPointerUp={swipeEnd}
                onPointerCancel={() => { swipeRef.current = null }}
                className="rounded-xl block aspect-[1/2] w-auto h-[calc(100dvh-290px)] min-h-[280px] max-h-[600px] md:pointer-fine:h-[600px] touch-none"
              />

              {flash && <div className="absolute inset-0 bg-white/30 rounded-3xl pointer-events-none animate-pulse" />}

              {!started && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 rounded-3xl backdrop-blur-sm">
                  <Trophy className="text-purple-400 mb-4" size={56} />
                  <p className="text-white font-bold text-2xl mb-4">Tetris</p>
                  <button onClick={startGame} className="bg-gradient-to-r from-purple-500 to-pink-600 px-8 py-3 rounded-xl text-white font-semibold hover:opacity-90 transition">
                    Start Game
                  </button>
                </div>
              )}

              {gameOver && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/85 rounded-3xl backdrop-blur-sm">
                  <p className="text-red-400 font-bold text-3xl mb-2">Game Over</p>
                  <p className="text-white text-lg mb-6">Score: {score}</p>
                  <button onClick={startGame} className="bg-gradient-to-r from-purple-500 to-pink-600 px-8 py-3 rounded-xl text-white font-semibold hover:opacity-90 transition">
                    Play Again
                  </button>
                </div>
              )}

              {paused && !gameOver && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 rounded-3xl backdrop-blur-sm">
                  <p className="text-white font-bold text-3xl mb-6">Paused</p>
                  <button onClick={() => setPaused(false)} className="bg-gradient-to-r from-purple-500 to-pink-600 px-8 py-3 rounded-xl text-white font-semibold hover:opacity-90 transition">
                    Resume
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Touch controls: small screens and any touch device */}
          <div className="grid grid-cols-5 gap-2 w-full max-w-sm md:pointer-fine:hidden">
            <button type="button" aria-label="Move left" {...press('left', true)} className="h-14 rounded-2xl border font-bold text-xl select-none touch-none active:scale-95 transition bg-blue-500/20 border-blue-500/40 text-blue-300">←</button>
            <button type="button" aria-label="Move right" {...press('right', true)} className="h-14 rounded-2xl border font-bold text-xl select-none touch-none active:scale-95 transition bg-blue-500/20 border-blue-500/40 text-blue-300">→</button>
            <button type="button" aria-label="Rotate" {...press('rotate')} className="h-14 rounded-2xl border font-bold text-xl select-none touch-none active:scale-95 transition bg-purple-500/20 border-purple-500/40 text-purple-300">↻</button>
            <button type="button" aria-label="Soft drop" {...press('down', true)} className="h-14 rounded-2xl border font-bold text-xl select-none touch-none active:scale-95 transition bg-yellow-500/20 border-yellow-500/40 text-yellow-300">↓</button>
            <button type="button" aria-label="Hard drop" {...press('drop')} className="h-14 rounded-2xl border font-bold text-xl select-none touch-none active:scale-95 transition bg-pink-500/30 border-pink-500/40 text-white !text-sm">DROP</button>
          </div>
          </div>

          <div className="flex flex-col gap-4 w-full md:w-56">
            <div className="bg-[#1a1a25]/60 backdrop-blur-xl border border-white/5 rounded-2xl p-4 shadow-lg">
              <p className="text-xs text-gray-400 mb-1">Score</p>
              <p className="text-3xl font-bold text-white">{score}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#1a1a25]/60 backdrop-blur-xl border border-purple-500/20 rounded-2xl p-4 shadow-lg">
                <p className="text-xs text-gray-400 mb-1">Level</p>
                <p className="text-2xl font-bold text-purple-400">{level}</p>
              </div>
              <div className="bg-[#1a1a25]/60 backdrop-blur-xl border border-blue-500/20 rounded-2xl p-4 shadow-lg">
                <p className="text-xs text-gray-400 mb-1">Lines</p>
                <p className="text-2xl font-bold text-blue-400">{lines}</p>
              </div>
            </div>

            {nextPiece && (
              <div className="bg-[#1a1a25]/60 backdrop-blur-xl border border-white/5 rounded-2xl p-4 shadow-lg">
                <p className="text-xs text-gray-400 mb-3">Next Piece</p>
                <div className="flex flex-col items-center justify-center h-20">
                  {nextPiece.shape.map((row, i) => (
                    <div key={i} className="flex">
                      {row.map((cell, j) => (
                        <div
                          key={j}
                          className="w-6 h-6"
                          style={{
                            backgroundColor: cell ? nextPiece.color : 'transparent',
                            border: cell ? '1px solid rgba(255,255,255,0.15)' : 'none',
                            boxShadow: cell ? `0 0 8px ${nextPiece.color}` : 'none',
                          }}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <button
                onClick={() => setMusicOn(!musicOn)}
                className={`flex-1 flex items-center justify-center gap-1 backdrop-blur-xl border rounded-xl px-2 py-2 text-xs transition ${musicOn ? 'bg-purple-500/20 border-purple-500/40 text-purple-300' : 'bg-[#1a1a25]/60 border-gray-800 text-gray-500'}`}
              >
                {musicOn ? <Volume2 size={14} /> : <VolumeX size={14} />} Music
              </button>
              <button
                onClick={() => setSoundOn(!soundOn)}
                className={`flex-1 flex items-center justify-center gap-1 backdrop-blur-xl border rounded-xl px-2 py-2 text-xs transition ${soundOn ? 'bg-purple-500/20 border-purple-500/40 text-purple-300' : 'bg-[#1a1a25]/60 border-gray-800 text-gray-500'}`}
              >
                {soundOn ? <Volume2 size={14} /> : <VolumeX size={14} />} SFX
              </button>
            </div>

            <button
              onClick={() => setPaused(!paused)}
              disabled={!started || gameOver}
              className="flex items-center justify-center gap-2 bg-[#1a1a25]/60 backdrop-blur-xl border border-white/5 px-4 py-3 rounded-xl text-sm text-gray-300 hover:border-purple-500/40 transition disabled:opacity-40"
            >
              {paused ? <Play size={16} /> : <Pause size={16} />}
              {paused ? 'Resume' : 'Pause'}
            </button>

            <button
              onClick={startGame}
              className="flex items-center justify-center gap-2 bg-gradient-to-r from-purple-500 to-pink-600 px-4 py-3 rounded-xl text-sm text-white font-semibold hover:opacity-90 transition shadow-lg shadow-purple-500/20"
            >
              <RotateCcw size={16} />
              {started ? 'Restart' : 'Start'}
            </button>
          </div>
        </div>

      </div>

      <style jsx>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-4px); }
          75% { transform: translateX(4px); }
        }
      `}</style>
    </div>
  )
}