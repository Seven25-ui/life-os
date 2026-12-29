'use client'

import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
  FileText,
  CheckSquare,
  Bookmark,
 
  Clock,
  Calendar as CalendarIcon,
  Target,
  BookOpen,
  Flame,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Calculator,
  ArrowUpRight,
} from 'lucide-react'
import Link from 'next/link'
import TodayPanel from '@/components/TodayPanel'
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
  const [calendarTasks, setCalendarTasks] = useState<any[]>([])
  const [currentDate, setCurrentDate] = useState<Date | null>(null)
  const [refresh, setRefresh] = useState(0)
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
      setCalendarTasks(calendarTasksRes.data || [])
    }
    fetchData()
  }, [router, supabase, refresh])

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
            <Link href="/profile" className="rounded-xl border border-white/20 px-4 py-2 text-sm text-gray-200 text-center hover:bg-white/10 transition">Edit profile</Link>
          </div>
        </div>
      </div>

      {/* Loan Calculator highlight */}
      <a
        href="https://calc-loan.sevengigs.online"
        className="group mb-6 flex items-center gap-4 rounded-2xl border border-teal-400/40 bg-gradient-to-r from-teal-500/25 to-emerald-500/10 p-4 md:p-5 transition hover:border-teal-300/70 focus-visible:outline-2 focus-visible:outline-teal-300"
      >
        <span className="shrink-0 rounded-xl bg-teal-400/20 p-3 text-teal-300">
          <Calculator size={28} />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-lg font-semibold text-white">Loan Calculator</span>
          <span className="block text-sm text-gray-300">Kwentaha ang monthly sa balay, sakyanan o motor</span>
        </span>
        <ArrowUpRight size={22} className="shrink-0 text-teal-300 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </a>

      <TodayPanel onTaskAdded={() => setRefresh(n => n + 1)} />

      {/* Stat cards */}
      <div className="grid grid-cols-4 md:grid-cols-8 mb-8 rounded-2xl border border-gray-800 bg-[#1a1a25]/70 p-2">
        {[
          { label: 'Notes', value: stats.notes, href: '/notes', Icon: FileText, color: 'text-blue-400' },
          { label: 'Pending', value: stats.activeTasks, href: '/tasks', Icon: CheckSquare, color: 'text-green-400' },
          { label: 'Done', value: stats.tasks - stats.activeTasks, href: '/tasks', Icon: CheckSquare, color: 'text-yellow-400' },
          { label: 'Bookmarks', value: stats.bookmarks, href: '/bookmarks', Icon: Bookmark, color: 'text-orange-400' },
          { label: 'Goals', value: stats.goals, href: '/goals', Icon: Target, color: 'text-purple-400' },
          { label: 'Journal', value: stats.journal, href: '/journal', Icon: BookOpen, color: 'text-pink-400' },
          { label: 'Habits', value: stats.habits, href: '/habits', Icon: Flame, color: 'text-red-400' },
          { label: 'Recipes', value: stats.recipes, href: '/recipes', Icon: ChefHat, color: 'text-teal-400' },
        ].map(({ label, value, href, Icon, color }) => (
          <Link key={label} href={href} title={label} className="group flex flex-col items-center gap-1 rounded-xl py-3 transition hover:bg-white/5">
            <Icon size={20} className={`transition group-hover:scale-125 ${color}`} />
            <p className={`text-xl font-bold ${value ? 'text-white' : 'text-gray-600'}`}>{value || '+'}</p>
            <p className="text-[11px] text-gray-400 text-center">{label}</p>
          </Link>
        ))}
      </div>

      {/* Bento Grid: Recent Notes + Active Tasks + Mini Calendar */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Recent Notes */}
        <div className="bg-[#1a1a25] border border-gray-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Clock size={18} className="text-blue-400" /> Recent Notes
            </h2>
            <Link href="/notes" className="text-xs text-blue-400 hover:underline">View all</Link>
          </div>
          {recentNotes.length === 0 ? (
            <div className="py-6 text-center">
              <FileText size={36} className="mx-auto mb-2 text-gray-600" />
              <p className="mb-3 text-sm text-gray-500">Wala pa kay notes.</p>
              <Link href="/notes" className="inline-block rounded-xl border border-purple-500/40 bg-purple-500/10 px-4 py-2 text-sm text-purple-300 hover:bg-purple-500/20 transition">Write note</Link>
            </div>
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