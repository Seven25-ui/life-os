'use client'

import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase'
import { useMusic } from '@/components/MusicPlayerProvider'

type Habit = { id: string; title: string; streak: number; last_completed: string | null }

// petsa sa imong lokal nga oras (YYYY-MM-DD)
const day = (offset = 0) => new Date(Date.now() + offset * 86400000).toLocaleDateString('en-CA')
const box = 'bg-[#1a1a25] border border-gray-800 rounded-2xl p-5'
const FOCUS = 25 * 60, BREAK = 5 * 60

export default function TodayPanel({ onTaskAdded }: { onTaskAdded: () => void }) {
  const [supabase] = useState(() => createClient())
  const [title, setTitle] = useState('')
  const [saving, setSaving] = useState(false)
  const [pending, setPending] = useState<{ id: string; title: string }[]>([])
  const [version, setVersion] = useState(0)
  const [habits, setHabits] = useState<Habit[]>([])
  const [isBreak, setIsBreak] = useState(false)
  const [left, setLeft] = useState(FOCUS)
  const [endsAt, setEndsAt] = useState<number | null>(null)
  const { isPlaying, togglePlay, tracks } = useMusic()

  const music = useRef((play: boolean) => {})
  music.current = (play) => { if (tracks.length && isPlaying !== play) togglePlay() }

  useEffect(() => {
    supabase.from('habits').select('*').then(({ data }) => setHabits(data || []))
  }, [supabase])

  useEffect(() => {
    supabase.from('tasks').select('id, title').eq('completed', false).order('created_at', { ascending: false }).limit(3)
      .then(({ data }) => setPending(data || []))
  }, [supabase, version])

  const finishTask = async (id: string) => {
    const { error } = await supabase.from('tasks').update({ completed: true }).eq('id', id)
    if (error) { toast.error('Wala na-save ang task'); return }
    setVersion(v => v + 1)
    onTaskAdded()
  }

  useEffect(() => {
    if (!endsAt) return
    const id = setInterval(() => {
      const s = Math.max(0, Math.round((endsAt - Date.now()) / 1000))
      setLeft(s)
      if (s > 0) return
      clearInterval(id)
      setEndsAt(null)
      setIsBreak(!isBreak)
      setLeft(isBreak ? FOCUS : BREAK)
      music.current(false)
      toast.success(isBreak ? 'Human na ang break. Focus na!' : 'Maayo! Break sa og 5 minutos.')
    }, 500)
    return () => clearInterval(id)
  }, [endsAt, isBreak])

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || saving) return
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('tasks').insert([{ title: title.trim(), priority: 'medium', user_id: user?.id }])
    setSaving(false)
    if (error) { toast.error('Wala na-save ang task'); return }
    setTitle('')
    toast.success('Task added!')
    setVersion(v => v + 1)
    onTaskAdded()
  }

  const markDone = async (h: Habit) => {
    const streak = h.last_completed === day(-1) ? h.streak + 1 : 1
    const { error } = await supabase.from('habits').update({ streak, last_completed: day() }).eq('id', h.id)
    if (error) { toast.error('Wala na-save ang habit'); return }
    setHabits(list => list.map(x => x.id === h.id ? { ...x, streak, last_completed: day() } : x))
  }

  const startStop = () => {
    if (endsAt) { setEndsAt(null); music.current(false); return }
    setEndsAt(Date.now() + left * 1000)
    if (!isBreak) music.current(true)
  }

  return (
    <div className="grid gap-4 md:grid-cols-3 mb-6">
      <form onSubmit={addTask} className={box}>
        <h2 className="font-semibold mb-3">Tasks</h2>
        <input id="quick-add" value={title} onChange={e => setTitle(e.target.value)} placeholder="Unsay buhaton? Enter para i-save"
          className="w-full rounded-xl bg-[#0f0f17] border border-gray-700 p-3 text-sm text-white" />
        <div className="mt-3 space-y-2">
          {pending.length === 0 && <p className="text-sm text-gray-500">Limpyo! Walay pending.</p>}
          {pending.map(t => (
            <label key={t.id} className="flex items-center gap-2 text-sm text-gray-200 cursor-pointer">
              <input type="checkbox" checked={false} onChange={() => finishTask(t.id)} className="accent-purple-500 h-4 w-4" />
              <span className="flex-1 truncate">{t.title}</span>
            </label>
          ))}
        </div>
      </form>

      <div className={box}>
        <h2 className="font-semibold mb-3">Habits karon</h2>
        {habits.length === 0 && <a href="/habits" className="inline-block rounded-xl border border-purple-500/40 bg-purple-500/10 px-4 py-2 text-sm text-purple-300 hover:bg-purple-500/20 transition">+ Dugang og habit</a>}
        <div className="space-y-2 max-h-32 overflow-y-auto">
          {habits.map(h => {
            const done = h.last_completed === day()
            const streak = done || h.last_completed === day(-1) ? h.streak : 0
            return (
              <label key={h.id} className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={done} disabled={done} onChange={() => markDone(h)} className="accent-purple-500 h-4 w-4" />
                <span className={`flex-1 truncate ${done ? 'text-gray-500 line-through' : 'text-gray-200'}`}>{h.title}</span>
                <span className="text-xs text-orange-400">🔥 {streak}</span>
              </label>
            )
          })}
        </div>
      </div>

      <div className={`${box} text-center`}>
        <h2 className="font-semibold">{isBreak ? 'Break' : 'Focus'}</h2>
        <div className="mx-auto my-2 grid h-24 w-24 place-items-center rounded-full"
          style={{ background: `conic-gradient(#a855f7 ${(1 - left / (isBreak ? BREAK : FOCUS)) * 360}deg, #2a2a3a 0deg)` }}>
          <div className="grid h-20 w-20 place-items-center rounded-full bg-[#1a1a25] text-xl font-bold text-white tabular-nums">
            {String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}
          </div>
        </div>
        <button onClick={startStop} className="rounded-xl bg-gradient-to-r from-purple-500 to-pink-600 px-5 py-1.5 text-sm font-semibold text-white">
          {endsAt ? 'Pause' : 'Start'}
        </button>
        <button onClick={() => { setEndsAt(null); setIsBreak(false); setLeft(FOCUS); music.current(false) }} className="ml-3 text-sm text-gray-400">Reset</button>
      </div>
    </div>
  )
}