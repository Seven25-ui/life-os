'use client'

import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Flame } from 'lucide-react'

type Habit = {
  id: string
  title: string
  streak: number
  last_completed: string | null
}

export default function HabitsPage() {
  const [habits, setHabits] = useState<Habit[]>([])
  const [title, setTitle] = useState('')
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      setUser(user)

      const { data } = await supabase
        .from('habits')
        .select('*')
        .order('created_at', { ascending: false })
      if (data) setHabits(data)
      setLoading(false)
    }
    fetchData()
  }, [router, supabase])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    const { data, error } = await supabase
      .from('habits')
      .insert([{ title, user_id: user.id }])
      .select()
      .single()

    if (error) { toast.error('Error creating habit'); return }
    if (data) {
      setHabits([data, ...habits])
      setTitle('')
      toast.success('Habit added! 🔥')
    }
  }

  const markDone = async (habit: Habit) => {
    const today = new Date().toLocaleDateString('en-CA')
    if (habit.last_completed === today) {
      toast.info('Na-mark na ni karon!')
      return
    }
    const newStreak = habit.last_completed === new Date(Date.now() - 86400000).toLocaleDateString('en-CA') ? habit.streak + 1 : 1
    const { data, error } = await supabase
      .from('habits')
      .update({ streak: newStreak, last_completed: today })
      .eq('id', habit.id)
      .select()
      .single()

    if (!error && data) {
      setHabits(habits.map((h) => (h.id === habit.id ? data : h)))
      toast.success(`🔥 Streak: ${newStreak} days!`)
    }
  }

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('habits').delete().eq('id', id)
    if (!error) {
      setHabits(habits.filter((h) => h.id !== id))
      toast.success('Habit deleted!')
    }
  }

  if (loading) return <div className="p-8 text-white">Loading...</div>

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <Flame className="text-orange-400" size={32} />
        <h1 className="text-3xl font-bold bg-gradient-to-r from-orange-400 to-red-500 bg-clip-text text-transparent">
          Habit Tracker
        </h1>
      </div>

      <form onSubmit={handleCreate} className="bg-[#1a1a25] border border-gray-800 p-6 rounded-2xl mb-8 flex gap-3">
        <input
          type="text"
          placeholder="New habit (e.g., Read 10 mins)..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="flex-1 bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white"
          required
        />
        <button
          type="submit"
          className="bg-gradient-to-r from-orange-500 to-red-600 px-6 py-2.5 rounded-xl font-semibold text-white hover:opacity-90 transition"
        >
          Add
        </button>
      </form>

      <div className="grid gap-4 md:grid-cols-2">
        {habits.length === 0 && (
          <p className="text-gray-500 col-span-2 text-center py-8">Wala pa kay habits. 🔥</p>
        )}
        {habits.map((habit) => {
          const doneToday = habit.last_completed === new Date().toLocaleDateString('en-CA')
          return (
            <div key={habit.id} className="bg-[#1a1a25] border border-gray-800 p-5 rounded-2xl flex justify-between items-center hover:border-orange-500/40 transition">
              <div>
                <h2 className="text-lg font-semibold text-white">{habit.title}</h2>
                <p className="text-sm text-gray-400 mt-1">🔥 Streak: {habit.streak} days</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => markDone(habit)}
                  disabled={doneToday}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                    doneToday
                      ? 'bg-green-500/20 text-green-400 cursor-not-allowed'
                      : 'bg-gradient-to-r from-orange-500 to-red-600 text-white hover:opacity-90'
                  }`}
                >
                  {doneToday ? '✓ Done' : 'Mark Done'}
                </button>
                <button
                  onClick={() => handleDelete(habit.id)}
                  className="text-red-400 text-sm hover:underline"
                >
                  Delete
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}