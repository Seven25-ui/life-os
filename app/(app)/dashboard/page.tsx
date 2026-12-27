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
  Calendar as CalendarIcon,
  Target,
  BookOpen,
  Flame,
  ChefHat,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import Link from 'next/link'
import StoriesWidget from '@/components/StoriesWidget'

export default function Dashboard() {
  const [user, setUser] = useState<any>(null)
  const [displayName, setDisplayName] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [stats, setStats] = useState({
    notes: 0,
    tasks: 0,
    activeTasks: 0,
    bookmarks: 0,
    goals: 0,
    journal: 0,
    habits: 0,
    recipes: 0,
  })
  const [recentNotes, setRecentNotes] = useState<any[]>([])
  const [recentTasks, setRecentTasks] = useState<any[]>([])
  const [calendarTasks, setCalendarTasks] = useState<any[]>([])
  const [currentDate, setCurrentDate] = useState<Date | null>(null)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    setCurrentDate(new Date())

    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }
      setUser(user)
      const { data: profile } = await supabase.from('profiles').select('display_name, avatar_url, bio').eq('id', user.id).single()
      if (profile) {
        setDisplayName(profile.display_name || '')
        setAvatarUrl(profile.avatar_url || '')
      }
      if (profile?.display_name) setDisplayName(profile.display_name)

      const [
        notesRes,
        tasksRes,
        bookmarksRes,
        goalsRes,
        journalRes,
        habitsRes,
        recipesRes,
        recentNotesRes,
        recentTasksRes,
        calendarTasksRes,
      ] = await Promise.all([
        supabase.from('notes').select('*', { count: 'exact', head: true }),
        supabase.from('tasks').select('*', { count: 'exact' }),
        supabase.from('bookmarks').select('*', { count: 'exact', head: true }),
        supabase.from('goals').select('*', { count: 'exact', head: true }),
        supabase.from('journal').select('*', { count: 'exact', head: true }),
        supabase.from('habits').select('*', { count: 'exact', head: true }),
        supabase.from('recipes').select('*', { count: 'exact', head: true }),
        supabase.from('notes').select('id, title, created_at').order('created_at', { ascending: false }).limit(3),
        supabase.from('tasks').select('id, title, priority, completed').eq('completed', false).order('created_at', { ascending: false }).limit(3),
        supabase.from('tasks').select('*').not('due_date', 'is', null),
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
        recipes: recipesRes.count || 0,
      })
      setRecentNotes(recentNotesRes.data || [])
      setRecentTasks(recentTasksRes.data || [])
      setCalendarTasks(calendarTasksRes.data || [])
    }
    fetchData()
  }, [router, supabase])

  if (!user || !currentDate) return <div className="p-8">Loading...</div>

  // Mini Calendar Logic
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const monthName = currentDate.toLocaleString('default', { month: 'long' })

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1))
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1))

  const getDateStr = (day: number) =>
    `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`

  const hasTasksOnDay = (day: number) =>
    calendarTasks.some((t) => t.due_date === getDateStr(day))

  const isToday = (day: number) => {
    const today = new Date()
    return today.getDate() === day && today.getMonth() === month && today.getFullYear() === year
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8 bg-[#1a1a25] border border-gray-800 rounded-3xl p-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {avatarUrl ? (
            <img src={avatarUrl} alt="Avatar" className="w-16 h-16 rounded-full object-cover border-2 border-blue-500/40" />
          ) : (
            <div className="w-16 h-16 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-2xl font-bold text-white">
              {displayName ? displayName[0].toUpperCase() : user.email[0].toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent flex items-center gap-2">
              Welcome back, {displayName || user.email.split('@')[0]} <Sparkles className="text-purple-400" size={28} />
            </h1>
            <p className="text-gray-400 text-sm mt-1">{user.email}</p>
          </div>
        </div>
        <Link href="/profile" className="hidden md:flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0f0f17] border border-gray-800 hover:border-blue-500/40 text-sm text-gray-300 transition">
          Edit Profile
        </Link>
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

      {/* Secondary Stats (Goals, Journal, Habits, Recipes, Calendar) */}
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

        <Link href="/recipes" className="bg-[#1a1a25] border border-gray-800 rounded-2xl p-5 hover:border-orange-500/40 transition">
          <div className="flex items-center gap-3 mb-2">
            <ChefHat className="text-orange-400" size={20} />
            <span className="text-sm text-gray-400">Recipes</span>
          </div>
          <p className="text-2xl font-bold">{stats.recipes}</p>
        </Link>
      </div>

      {/* Bento Grid: Recent Notes + Active Tasks + Mini Calendar */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Recent Notes */}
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

        {/* Active Tasks */}
        <div className="bg-[#1a1a25] border border-gray-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <TrendingUp size={18} className="text-green-400" /> Active Tasks
            </h2>
            <Link href="/tasks" className="text-xs text-green-400 hover:underline">View all</Link>
          </div>
          {recentTasks.length === 0 ? (
            <p className="text-sm text-gray-500">Wala na'y pending tasks. </p>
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

        {/* Mini Calendar Widget */}
        <div className="bg-[#1a1a25] border border-gray-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <CalendarIcon size={16} className="text-purple-400" />
              {monthName} {year}
            </h2>
            <div className="flex gap-1">
              <button onClick={prevMonth} className="p-1.5 rounded-lg bg-[#0f0f17] border border-gray-800 hover:border-gray-600 transition">
                <ChevronLeft size={14} />
              </button>
              <button onClick={nextMonth} className="p-1.5 rounded-lg bg-[#0f0f17] border border-gray-800 hover:border-gray-600 transition">
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-gray-500 mb-1">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <div key={i} className="font-semibold">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstDay }).map((_, i) => (
              <div key={`empty-${i}`} className="h-7" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1
              const today = isToday(day)
              const hasTask = hasTasksOnDay(day)
              return (
                <Link
                  key={day}
                  href="/calendar"
                  className={`h-7 rounded-lg flex items-center justify-center text-xs relative transition ${
                    today
                      ? 'bg-blue-500 text-white font-bold'
                      : 'text-gray-300 hover:bg-gray-800'
                  }`}
                >
                  {day}
                  {hasTask && !today && (
                    <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-purple-400" />
                  )}
                </Link>
              )
            })}
          </div>

          <Link
            href="/calendar"
            className="block text-center text-xs text-blue-400 hover:underline mt-4"
          >
            Open Full Calendar 
          </Link>
        </div>
      </div>
    <StoriesWidget />
</div>
  )
}