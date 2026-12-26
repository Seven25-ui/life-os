'use client'

import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { BookOpen } from 'lucide-react'

type Entry = {
  id: string
  content: string
  mood: string
  created_at: string
}

const moodEmoji: Record<string, string> = {
  happy: '😊',
  neutral: '😐',
  sad: '😢',
  excited: '🤩',
  tired: '😴',
}

export default function JournalPage() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [content, setContent] = useState('')
  const [mood, setMood] = useState('neutral')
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
        .from('journal')
        .select('*')
        .order('created_at', { ascending: false })
      if (data) setEntries(data)
      setLoading(false)
    }
    fetchData()
  }, [router, supabase])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim()) return

    const { data, error } = await supabase
      .from('journal')
      .insert([{ content, mood, user_id: user.id }])
      .select()
      .single()

    if (error) { toast.error('Error saving journal'); return }
    if (data) {
      setEntries([data, ...entries])
      setContent('')
      toast.success('Journal entry saved! 📓')
    }
  }

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('journal').delete().eq('id', id)
    if (!error) {
      setEntries(entries.filter((e) => e.id !== id))
      toast.success('Entry deleted!')
    }
  }

  if (loading) return <div className="p-8 text-white">Loading...</div>

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <BookOpen className="text-pink-400" size={32} />
        <h1 className="text-3xl font-bold bg-gradient-to-r from-pink-400 to-rose-500 bg-clip-text text-transparent">
          Journal
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="bg-[#1a1a25] border border-gray-800 p-6 rounded-2xl space-y-4 mb-8">
        <textarea
          placeholder="How was your day?..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white placeholder-gray-500"
          rows={3}
          required
        />
        <div>
          <p className="text-sm text-gray-400 mb-2">Mood:</p>
          <div className="flex gap-3 flex-wrap">
            {Object.entries(moodEmoji).map(([key, emoji]) => (
              <button
                key={key}
                type="button"
                onClick={() => setMood(key)}
                className={`px-4 py-2 rounded-xl text-2xl transition ${
                  mood === key
                    ? 'bg-pink-500/20 border border-pink-500/40'
                    : 'bg-gray-800 hover:bg-gray-700'
                }`}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
        <button
          type="submit"
          className="bg-gradient-to-r from-pink-500 to-rose-600 px-6 py-2.5 rounded-xl font-semibold text-white hover:opacity-90 transition"
        >
          Save Entry
        </button>
      </form>

      <div className="space-y-4">
        {entries.length === 0 && <p className="text-gray-500 text-center py-8">Wala pa kay journal entries. 📓</p>}
        {entries.map((entry) => (
          <div key={entry.id} className="bg-[#1a1a25] border border-gray-800 p-5 rounded-2xl hover:border-pink-500/40 transition">
            <div className="flex justify-between items-center mb-2">
              <span className="text-2xl">{moodEmoji[entry.mood] || '😐'}</span>
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-500">
                  {new Date(entry.created_at).toLocaleDateString()}
                </span>
                <button onClick={() => handleDelete(entry.id)} className="text-red-400 text-sm hover:underline">
                  Delete
                </button>
              </div>
            </div>
            <p className="text-gray-300 whitespace-pre-wrap">{entry.content}</p>
          </div>
        ))}
      </div>
    </div>
  )
}