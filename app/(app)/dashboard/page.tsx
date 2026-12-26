'use client'

import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
  FileText,
  CheckSquare,
  Bookmark,
  TrendingUp,
  Sparkles,
  Clock,
  Calendar,
  Target,
  BookOpen,
  Flame
} from 'lucide-react'
import Link from 'next/link'

export default function Dashboard() {
  const [user, setUser] = useState<any>(null)
  const [stats, setStats] = useState({
    notes: 0,
    tasks: 0,
    activeTasks: 0,
    bookmarks: 0,
    goals: 0,
    journal: 0,
    habits: 0,
  })
  const [recentNotes, setRecentNotes] = useState<any[]>([])
  const [recentTasks, setRecentTasks] = useState<any[]>([])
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

      const [
        notesRes,
        tasksRes,
        bookmarksRes,
        goalsRes,
        journalRes,
        habitsRes,
        recentNotesRes,
        recentTasksRes,
      ] = await Promise.all([
        supabase.from('notes').select('*', { count: 'exact', head: true }),
        supabase.from('tasks').select('*', { count: 'exact' }),
        supabase.from('bookmarks').select('*', { count: 'exact', head: true }),
        supabase.from('goals').select('*', { count: 'exact', head: true }),
        supabase.from('journal').select('*', { count: 'exact', head: true }),
        supabase.from('habits').select('*', { count: 'exact', head: true }),
        supabase.from('notes').select('id, title, created_at').order('created_at', { ascending: false }).limit(3),
        supabase.from('tasks').select('id, title, priority, completed').eq('completed', false).order('created_at', { ascending: false }).limit(3),
      ])

      const allTasks = tasksRes.data || []
      setStats({
        notes: notesRes.count || 0,
        tasks: allTasks.length,
        activeTasks: allTasks.filter((t: any) => !t.completed).length,
        bookmarks: bookmarksRes.count || 0,
        goals: goalsRes.count || 0,
        journal: journalRes.count || 0,
        habits: habitsRes.count || 0,
      })
      setRecentNotes(recentNotesRes.data || [])
      setRecentTasks(recentTasksRes.data || [])
    }
    fetchData()
  }, [router, supabase])

  if (!user) return <div className="p-8">Loading...</div>

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent flex items-center gap-3">
          Welcome back <Sparkles className="text-purple-400" size={32} />
        </h1>
        <p className="text-gray-400 mt-2">{user.email}</p>
      </div>

      {/* Main Stats */}
      <div className="grid gap-6 md:grid-cols-4 mb-8">
        <div className="bg-[#1a1a25] border border-gray-800 rounded-2xl p-6 hover:border-blue-500/40 transition">
          <div className="flex items-center justify-between mb-2">
            <FileText className="text-blue-400" size={24} />
            <span className="text-xs text-gray-500">Total</span>
          </div>
          <p className="text-3xl font-bold">{stats.notes}</p>
          <p className="text-sm text-gray-400">Notes</p>
        </div>

        <div className="bg-[#1a1a25] border border-gray-800 rounded-2xl p-6 hover:border-green-500/40 transition">
          <div className="flex items-center justify-between mb-2">
            <CheckSquare className="text-green-400" size={24} />
            <span className="text-xs text-gray-500">Active</span>
          </div>
          <p className="text-3xl font-bold">{stats.activeTasks}</p>
          <p className="text-sm text-gray-400">Pending Tasks</p>
        </div>

        <div className="bg-[#1a1a25] border border-gray-800 rounded-2xl p-6 hover:border-yellow-500/40 transition">
          <div className="flex items-center justify-between mb-2">
            <CheckSquare className="text-yellow-400" size={24} />
            <span className="text-xs text-gray-500">Done</span>
          </div>
          <p className="text-3xl font-bold">{stats.tasks - stats.activeTasks}</p>
          <p className="text-sm text-gray-400">Completed Tasks</p>
        </div>

        <div className="bg-[#1a1a25] border border-gray-800 rounded-2xl p-6 hover:border-orange-500/40 transition">
          <div className="flex items-center justify-between mb-2">
            <Bookmark className="text-orange-400" size={24} />
            <span className="text-xs text-gray-500">Total</span>
          </div>
          <p className="text-3xl font-bold">{stats.bookmarks}</p>
          <p className="text-sm text-gray-400">Bookmarks</p>
        </div>
      </div>

      {/* Secondary Stats (Goals, Journal, Habits, Calendar) */}
      <div className="grid gap-6 md:grid-cols-4 mb-10">
        <Link href="/goals" className="bg-[#1a1a25] border border-gray-800 rounded-2xl p-5 hover:border-purple-500/40 transition">
          <div className="flex items-center gap-3 mb-2">
            <Target className="text-purple-400" size={20} />
            <span className="text-sm text-gray-400">Goals</span>
          </div>
          <p className="text-2xl font-bold">{stats.goals}</p>
        </Link>

        <Link href="/journal" className="bg-[#1a1a25] border border-gray-800 rounded-2xl p-5 hover:border-pink-500/40 transition">
          <div className="flex items-center gap-3 mb-2">
            <BookOpen className="text-pink-400" size={20} />
            <span className="text-sm text-gray-400">Journal</span>
          </div>
          <p className="text-2xl font-bold">{stats.journal}</p>
        </Link>

        <Link href="/habits" className="bg-[#1a1a25] border border-gray-800 rounded-2xl p-5 hover:border-red-500/40 transition">
          <div className="flex items-center gap-3 mb-2">
            <Flame className="text-red-400" size={20} />
            <span className="text-sm text-gray-400">Habits</span>
          </div>
          <p className="text-2xl font-bold">{stats.habits}</p>
        </Link>

        <Link href="/calendar" className="bg-[#1a1a25] border border-gray-800 rounded-2xl p-5 hover:border-blue-500/40 transition">
          <div className="flex items-center gap-3 mb-2">
            <Calendar className="text-blue-400" size={20} />
            <span className="text-sm text-gray-400">Calendar</span>
          </div>
          <p className="text-2xl font-bold">View</p>
        </Link>
      </div>

      {/* Recent Activity */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="bg-[#1a1a25] border border-gray-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Clock size={18} className="text-blue-400" /> Recent Notes
            </h2>
            <Link href="/notes" className="text-xs text-blue-400 hover:underline">View all</Link>
          </div>
          {recentNotes.length === 0 ? (
            <p className="text-sm text-gray-500">Wala pa kay notes.</p>
          ) : (
            <div className="space-y-2">
              {recentNotes.map((n) => (
                <Link key={n.id} href="/notes" className="block p-3 rounded-xl bg-[#0f0f17] border border-gray-800 hover:border-blue-500/40 transition">
                  <p className="text-sm text-white font-medium truncate">{n.title}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{new Date(n.created_at).toLocaleDateString()}</p>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#1a1a25] border border-gray-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <TrendingUp size={18} className="text-green-400" /> Active Tasks
            </h2>
            <Link href="/tasks" className="text-xs text-green-400 hover:underline">View all</Link>
          </div>
          {recentTasks.length === 0 ? (
            <p className="text-sm text-gray-500">Wala na'y pending tasks. 🎉</p>
          ) : (
            <div className="space-y-2">
              {recentTasks.map((t) => (
                <Link key={t.id} href="/tasks" className="block p-3 rounded-xl bg-[#0f0f17] border border-gray-800 hover:border-green-500/40 transition">
                  <p className="text-sm text-white font-medium truncate">{t.title}</p>
                  <p className="text-xs text-gray-500 mt-0.5 capitalize">Priority: {t.priority}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}