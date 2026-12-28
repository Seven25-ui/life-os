'use client'

import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
  FileText,
  CheckSquare,
  Bookmark,
  TrendingUp,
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
      {/* Hero */}
      <div className="relative overflow-hidden mb-6 rounded-3xl border border-white/10 bg-gradient-to-br from-blue-600/30 via-purple-600/25 to-pink-600/20 p-6 md:p-8">
        <div className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-purple-500/30 blur-3xl" />
        <div className="relative flex flex-col md:flex-row md:items-center gap-6">
          <div className="h-24 w-24 shrink-0 rounded-full bg-gradient-to-tr from-blue-400 via-purple-500 to-pink-500 p-1">
            {avatarUrl ? (
              <img src={avatarUrl} alt="Avatar" className="h-full w-full rounded-full object-cover border-4 border-[#14141f]" />
            ) : (
              <div className="h-full w-full rounded-full bg-[#14141f] flex items-center justify-center text-3xl font-bold text-white">
                {(displayName || user.email)[0].toUpperCase()}
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-purple-200">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </p>
            <h1 className="text-3xl md:text-4xl font-bold text-white mt-1">
              {new Date().getHours() < 12 ? 'Maayong buntag' : new Date().getHours() < 18 ? 'Maayong hapon' : 'Maayong gabii'}, {displayName || user.email.split('@')[0]}
            </h1>
            <div className="mt-4 max-w-md">
              <div className="flex justify-between text-xs text-gray-300 mb-1.5">
                <span>Task progress</span>
                <span>{stats.tasks - stats.activeTasks} of {stats.tasks} done</span>
              </div>
              <div className="h-2 rounded-full bg-black/30">
                <div className="h-2 rounded-full bg-gradient-to-r from-blue-400 to-pink-400 transition-all duration-700" style={{ width: `${stats.tasks ? ((stats.tasks - stats.activeTasks) / stats.tasks) * 100 : 0}%` }} />
              </div>
            </div>
          </div>
          <div className="flex md:flex-col gap-2">
            <Link href="/tasks" className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-gray-900 text-center hover:bg-purple-100 transition">Add task</Link>
            <Link href="/notes" className="rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm text-white text-center hover:bg-white/20 transition">Write note</Link>
            <Link href="/profile" className="rounded-xl border border-white/20 px-4 py-2 text-sm text-gray-200 text-center hover:bg-white/10 transition">Edit profile</Link>
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        {[
          { label: 'Notes', value: stats.notes, href: '/notes', Icon: FileText, tone: 'from-blue-500/25 border-blue-500/30', color: 'text-blue-400' },
          { label: 'Pending tasks', value: stats.activeTasks, href: '/tasks', Icon: CheckSquare, tone: 'from-green-500/25 border-green-500/30', color: 'text-green-400' },
          { label: 'Completed tasks', value: stats.tasks - stats.activeTasks, href: '/tasks', Icon: CheckSquare, tone: 'from-yellow-500/25 border-yellow-500/30', color: 'text-yellow-400' },
          { label: 'Bookmarks', value: stats.bookmarks, href: '/bookmarks', Icon: Bookmark, tone: 'from-orange-500/25 border-orange-500/30', color: 'text-orange-400' },
          { label: 'Goals', value: stats.goals, href: '/goals', Icon: Target, tone: 'from-purple-500/25 border-purple-500/30', color: 'text-purple-400' },
          { label: 'Journal', value: stats.journal, href: '/journal', Icon: BookOpen, tone: 'from-pink-500/25 border-pink-500/30', color: 'text-pink-400' },
          { label: 'Habits', value: stats.habits, href: '/habits', Icon: Flame, tone: 'from-red-500/25 border-red-500/30', color: 'text-red-400' },
          { label: 'Recipes', value: stats.recipes, href: '/recipes', Icon: ChefHat, tone: 'from-teal-500/25 border-teal-500/30', color: 'text-teal-400' },
        ].map(({ label, value, href, Icon, tone, color }) => (
          <Link key={label} href={href} className={`group relative overflow-hidden rounded-2xl border bg-gradient-to-br ${tone} to-[#1a1a25] p-5 transition hover:-translate-y-1 hover:shadow-xl`}>
            <Icon size={88} className={`absolute -right-4 -bottom-4 opacity-15 transition group-hover:scale-110 ${color}`} />
            <Icon size={22} className={color} />
            <p className="mt-3 text-4xl font-bold text-white">{value}</p>
            <p className="text-sm text-gray-300">{label}</p>
          </Link>
        ))}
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
            <p className="text-sm text-gray-500">Wala na&apos;y pending tasks.</p>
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

          <Link href="/calendar" className="block text-center text-xs text-blue-400 hover:underline mt-4">
            Open Full Calendar
          </Link>
        </div>
      </div>
      <StoriesWidget />
    </div>
  )
}