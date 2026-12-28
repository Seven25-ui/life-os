'use client'

import { useEffect, useRef, useState } from 'react'

const MODES = ['Bars', 'Waves', 'Particles', 'Spiral']
const pick = (not: number) => (not + 1 + Math.floor(Math.random() * (MODES.length - 1))) % MODES.length

export default function Visualizer({ playing, trackId }: { playing: boolean; trackId?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [mode, setMode] = useState(0)

  // random style kada bag-ong kanta
  useEffect(() => setMode(m => pick(m)), [trackId])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const W = (canvas.width = 900)
    const H = (canvas.height = 320)
    const seed = Array.from({ length: 64 }, () => Math.random())
    const hue = Math.random() * 360
    let t = 0, energy = 0.08, frame = 0

    const draw = () => {
      energy += ((playing ? 1 : 0.08) - energy) * 0.05
      t += 0.007 * energy + 0.001
      ctx.fillStyle = 'rgba(15, 15, 23, 0.25)'
      ctx.fillRect(0, 0, W, H)
      const level = (i: number) =>
        energy * Math.abs(Math.sin(t * (2 + seed[i] * 4) + i) * Math.sin(t * 1.3 + seed[i] * 9))

      if (mode === 0) {
        seed.forEach((_, i) => {
          const h = 6 + level(i) * H * 0.8
          ctx.fillStyle = `hsl(${hue + i * 3}, 85%, 62%)`
          ctx.fillRect(i * (W / 64) + 2, H - h, W / 64 - 4, h)
        })
      } else if (mode === 1) {
        for (let w = 0; w < 5; w++) {
          ctx.beginPath()
          for (let x = 0; x <= W; x += 8) {
            const y = H / 2 + Math.sin(x * 0.01 * (1 + seed[w]) + t * (3 + w)) * level(w + 10) * H * 0.4 + (w - 2) * 8
            if (x) ctx.lineTo(x, y)
            else ctx.moveTo(x, y)
          }
          ctx.strokeStyle = `hsl(${hue + w * 35}, 85%, 65%)`
          ctx.lineWidth = 2
          ctx.stroke()
        }
      } else if (mode === 2) {
        seed.forEach((s, i) => {
          const a = t * (0.3 + s) + i
          const r = 30 + s * 120 + level(i) * 90
          ctx.beginPath()
          ctx.arc(W / 2 + Math.cos(a) * r * 2.2, H / 2 + Math.sin(a * 1.3) * r * 0.8, 2 + level(i) * 9, 0, Math.PI * 2)
          ctx.fillStyle = `hsl(${hue + i * 4}, 90%, 65%)`
          ctx.fill()
        })
      }
      if (mode === 3) {
        for (let i = 0; i < 180; i++) {
          const a = i * 0.21 + t * 1.5
          const r = 6 + i * 0.8 + level(i % 64) * 18
          ctx.beginPath()
          ctx.arc(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r, 1.5 + i * 0.015 + level(i % 64) * 4, 0, Math.PI * 2)
          ctx.fillStyle = `hsl(${hue + i * 2}, 90%, 65%)`
          ctx.fill()
        }
      }
      frame = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(frame)
  }, [mode, playing])

  return (
    <button type="button" onClick={() => setMode(m => pick(m))} title="Change visualizer"
      className="relative block w-full overflow-hidden rounded-3xl border border-gray-800 bg-[#0f0f17]">
      <canvas ref={canvasRef} className="block w-full h-64 lg:h-80" />
      <span className="absolute bottom-3 right-4 text-xs text-gray-400">{MODES[mode]}</span>
    </button>
  )
}