'use client'

import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

type Task = {
  id: string
  title: string
  description: string | null
  due_date: string | null
  priority: 'low' | 'medium' | 'high'
  completed: boolean
  created_at: string
}

export default function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all')
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }
      setUser(user)

      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .order('created_at', { ascending: false })

      if (!error && data) setTasks(data)
      setLoading(false)
    }
    fetchData()
  }, [router, supabase])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    if (editingId) {
      const { data, error } = await supabase
        .from('tasks')
        .update({ title, description, due_date: dueDate || null, priority })
        .eq('id', editingId)
        .select()
        .single()

      if (error) {
        toast.error('Failed to update task')
        return
      }
      if (data) {
        setTasks(tasks.map((t) => (t.id === editingId ? data : t)))
        resetForm()
        toast.success('Task updated!')
      }
    } else {
      const { data, error } = await supabase
        .from('tasks')
        .insert([{ title, description, due_date: dueDate || null, priority, user_id: user.id }])
        .select()
        .single()

      if (error) {
        toast.error('Failed to create task')
        return
      }
      if (data) {
        setTasks([data, ...tasks])
        resetForm()
        toast.success('Task created!')
      }
    }
  }

  const resetForm = () => {
    setEditingId(null)
    setTitle('')
    setDescription('')
    setDueDate('')
    setPriority('medium')
  }

  const handleEdit = (task: Task) => {
    setEditingId(task.id)
    setTitle(task.title)
    setDescription(task.description || '')
    setDueDate(task.due_date || '')
    setPriority(task.priority)
  }

  const toggleComplete = async (id: string, completed: boolean) => {
    const { error } = await supabase
      .from('tasks')
      .update({ completed: !completed })
      .eq('id', id)

    if (error) {
      toast.error('Failed to update task')
      return
    }
    setTasks(tasks.map((t) => (t.id === id ? { ...t, completed: !completed } : t)))
    toast.success(!completed ? 'Task completed! 🎉' : 'Task reopened')
  }

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('tasks').delete().eq('id', id)
    if (error) {
      toast.error('Failed to delete task')
      return
    }
    setTasks(tasks.filter((t) => t.id !== id))
    toast.success('Task deleted!')
  }

  const filteredTasks = tasks.filter((t) => {
    if (filter === 'active') return !t.completed
    if (filter === 'completed') return t.completed
    return true
  })

  const priorityColor = (p: string) => {
    if (p === 'high') return 'bg-red-500/10 text-red-400 border-red-500/20'
    if (p === 'medium') return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
    return 'bg-green-500/10 text-green-400 border-green-500/20'
  }

  if (loading) return <div className="p-8 text-white bg-[#0f0f17] min-h-screen">Loading...</div>

  return (
    <main className="min-h-screen bg-[#0f0f17] text-white p-8 max-w-5xl mx-auto">
      <div className="flex justify-between items-center mb-8 bg-[#1a1a25] p-6 rounded-2xl border border-gray-800">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-green-400 to-emerald-500 bg-clip-text text-transparent">
            ✅ Tasks
          </h1>
          <p className="text-gray-400 text-sm mt-1">Manage your daily to-dos</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-[#1a1a25] border border-gray-800 p-6 rounded-2xl space-y-4 mb-8">
        <h2 className="text-lg font-semibold text-gray-200">
          {editingId ? '✏️ Edit Task' : '➕ Add New Task'}
        </h2>
        <input
          type="text"
          placeholder="Task title..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-green-500"
          required
        />
        <textarea
          placeholder="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-green-500"
          rows={2}
        />
        <div className="flex flex-wrap gap-4">
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white focus:outline-none focus:border-green-500"
          />
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as any)}
            className="bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white focus:outline-none focus:border-green-500"
          >
            <option value="low">Low Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="high">High Priority</option>
          </select>
        </div>
        <div className="flex gap-3">
          <button
            type="submit"
            className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white px-6 py-2.5 rounded-xl font-semibold transition"
          >
            {editingId ? 'Save Changes' : 'Add Task'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="bg-gray-800 hover:bg-gray-700 px-6 py-2.5 rounded-xl transition"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="flex gap-2 mb-6">
        {(['all', 'active', 'completed'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-lg text-sm capitalize transition ${
              filter === f
                ? 'bg-green-500/20 text-green-400 border border-green-500/40'
                : 'bg-gray-800/50 text-gray-400 border border-gray-800 hover:bg-gray-800'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filteredTasks.length === 0 && (
          <p className="text-gray-500 text-center py-8">Wala pa kay tasks dinhi. 🚀</p>
        )}
        {filteredTasks.map((task) => (
          <div
            key={task.id}
            className="bg-[#1a1a25] border border-gray-800 p-5 rounded-2xl hover:border-green-500/40 transition flex justify-between items-start gap-4"
          >
            <div className="flex items-start gap-4">
              <input
                type="checkbox"
                checked={task.completed}
                onChange={() => toggleComplete(task.id, task.completed)}
                className="mt-1.5 w-5 h-5 accent-green-500 cursor-pointer"
              />
              <div>
                <h2 className={`text-lg font-semibold transition ${task.completed ? 'line-through text-gray-500' : 'text-white'}`}>
                  {task.title}
                </h2>
                {task.description && (
                  <p className="text-sm text-gray-400 mt-1">{task.description}</p>
                )}
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <span className={`text-xs px-2.5 py-0.5 rounded-full border capitalize ${priorityColor(task.priority)}`}>
                    {task.priority}
                  </span>
                  {task.due_date && (
                    <span className="text-xs text-gray-400 bg-gray-800 px-2.5 py-0.5 rounded-full">
                      📅 {task.due_date}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex gap-3 shrink-0">
              <button onClick={() => handleEdit(task)} className="text-blue-400 text-sm hover:underline">
                Edit
              </button>
              <button onClick={() => handleDelete(task.id)} className="text-red-400 text-sm hover:underline">
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  )
}