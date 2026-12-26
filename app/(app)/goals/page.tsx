'use client'

import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Target } from 'lucide-react'

type Goal = {
  id: string
  title: string
  description: string | null
  progress: number
  target_date: string | null
  completed: boolean
}

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [targetDate, setTargetDate] = useState('')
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
        .from('goals')
        .select('*')
        .order('created_at', { ascending: false })
      if (data) setGoals(data)
      setLoading(false)
    }
    fetchData()
  }, [router, supabase])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    const { data, error } = await supabase
      .from('goals')
      .insert([{ title, description, target_date: targetDate || null, user_id: user.id }])
      .select()
      .single()

    if (error) { toast.error('Error creating goal'); return }
    if (data) {
      setGoals([data, ...goals])
      setTitle(''); setDescription(''); setTargetDate('')
      toast.success('Goal created! 🎯')
    }
  }

  const updateProgress = async (id: string, progress: number) => {
    const { data, error } = await supabase
      .from('goals')
      .update({ progress })
      .eq('id', id)
      .select()
      .single()

    if (!error && data) {
      setGoals(goals.map((g) => (g.id === id ? data : g)))
    }
  }

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('goals').delete().eq('id', id)
    if (!error) {
      setGoals(goals.filter((g) => g.id !== id))
      toast.success('Goal deleted!')
    }
  }

  if (loading) return <div className="p-8 text-white">Loading...</div>

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <Target className="text-purple-400" size={32} />
        <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
          Goals
        </h1>
      </div>

      <form onSubmit={handleCreate} className="bg-[#1a1a25] border border-gray-800 p-6 rounded-2xl space-y-4 mb-8">
        <input
          type="text"
          placeholder="Goal title..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white"
          required
        />
        <input
          type="text"
          placeholder="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white"
        />
        <input
          type="date"
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
          className="bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white"
        />
        <button
          type="submit"
          className="bg-gradient-to-r from-purple-500 to-pink-600 px-6 py-2.5 rounded-xl font-semibold text-white hover:opacity-90 transition"
        >
          Add Goal
        </button>
      </form>

      <div className="space-y-4">
        {goals.length === 0 && <p className="text-gray-500 text-center py-8">Wala pa kay goals. 🎯</p>}
        {goals.map((goal) => (
          <div key={goal.id} className="bg-[#1a1a25] border border-gray-800 p-5 rounded-2xl hover:border-purple-500/40 transition">
            <div className="flex justify-between items-start mb-3">
              <div>
                <h2 className="text-lg font-semibold text-white">{goal.title}</h2>
                {goal.description && <p className="text-sm text-gray-400 mt-1">{goal.description}</p>}
              </div>
              <div className="flex items-center gap-3">
                {goal.target_date && <span className="text-xs text-gray-500">📅 {goal.target_date}</span>}
                <button onClick={() => handleDelete(goal.id)} className="text-red-400 text-sm hover:underline">
                  Delete
                </button>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Progress</span>
                <span>{goal.progress}%</span>
              </div>
              <div className="w-full bg-gray-800 rounded-full h-2.5">
                <div
                  className="bg-gradient-to-r from-purple-500 to-pink-500 h-2.5 rounded-full transition-all"
                  style={{ width: `${goal.progress}%` }}
                />
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={goal.progress}
                onChange={(e) => updateProgress(goal.id, parseInt(e.target.value))}
                className="w-full mt-2 accent-purple-500 cursor-pointer"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}