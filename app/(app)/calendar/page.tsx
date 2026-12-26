'use client'

import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Calendar as CalendarIcon } from 'lucide-react'

type Task = {
  id: string
  title: string
  due_date: string | null
  completed: boolean
  priority: string
}

export default function CalendarPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }

      const { data } = await supabase
        .from('tasks')
        .select('*')
        .not('due_date', 'is', null)
        .order('due_date', { ascending: true })

      if (data) setTasks(data)
      setLoading(false)
    }
    fetchData()
  }, [router, supabase])

  if (loading) return <div className="p-8 text-white">Loading...</div>

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <CalendarIcon className="text-blue-400" size={32} />
        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
          Task Calendar
        </h1>
      </div>

      <div className="space-y-4">
        {tasks.length === 0 && (
          <p className="text-gray-500 text-center py-8">Walay tasks nga adunay due date. 📅</p>
        )}
        {tasks.map((task) => (
          <div
            key={task.id}
            className="bg-[#1a1a25] border border-gray-800 p-5 rounded-2xl flex justify-between items-center hover:border-blue-500/40 transition"
          >
            <div>
              <p className={`text-white font-semibold ${task.completed ? 'line-through text-gray-500' : ''}`}>
                {task.title}
              </p>
              <p className="text-sm text-gray-400 mt-1">📅 Due: {task.due_date}</p>
            </div>
            <span className="text-xs text-gray-500 capitalize bg-gray-800 px-3 py-1 rounded-full">
              {task.priority}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}