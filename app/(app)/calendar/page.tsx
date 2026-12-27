'use client'

import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Plus, Sparkles } from 'lucide-react'
import Link from 'next/link'

type Task = {
  id: string
  title: string
  due_date: string
  completed: boolean
  priority: 'low' | 'medium' | 'high'
}

export default function CalendarPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [currentDate, setCurrentDate] = useState<Date | null>(null)
  const [selectedDay, setSelectedDay] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    setCurrentDate(new Date())

    const fetchTasks = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }

      const { data } = await supabase
        .from('tasks')
        .select('*')
        .not('due_date', 'is', null)

      if (data) setTasks(data)
      setLoading(false)
    }
    fetchTasks()
  }, [router, supabase])

  if (loading || !currentDate) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-gray-400">
        <div className="animate-pulse">Loading calendar...</div>
      </div>
    )
  }

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const prevMonth = () => { setCurrentDate(new Date(year, month - 1, 1)); setSelectedDay(null) }
  const nextMonth = () => { setCurrentDate(new Date(year, month + 1, 1)); setSelectedDay(null) }
  const goToToday = () => { setCurrentDate(new Date()); setSelectedDay(new Date().getDate()) }

  const monthName = currentDate.toLocaleString('default', { month: 'long' })

  const getDateStr = (day: number) =>
    `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`

  const tasksForDay = (day: number) =>
    tasks.filter((t) => t.due_date === getDateStr(day))

  const selectedTasks = selectedDay ? tasksForDay(selectedDay) : []

  const isToday = (day: number) => {
    const today = new Date()
    return today.getDate() === day && today.getMonth() === month && today.getFullYear() === year
  }

  const getPriorityGradient = (p: string) => {
    if (p === 'high') return 'from-red-500 to-rose-500'
    if (p === 'medium') return 'from-yellow-500 to-orange-500'
    return 'from-blue-500 to-cyan-500'
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Title & Nav */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 border border-blue-500/30">
            <CalendarIcon className="text-blue-400" size={28} />
          </div>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent flex items-center gap-2">
              Calendar <Sparkles size={20} className="text-purple-400" />
            </h1>
            <p className="text-gray-500 text-sm">Interactive month view</p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-center md:self-auto">
          <button onClick={prevMonth} className="p-2.5 rounded-xl bg-[#1a1a25] border border-gray-800 hover:border-blue-500/50 hover:bg-blue-500/10 transition">
            <ChevronLeft size={18} />
          </button>
          <span className="text-lg font-semibold min-w-[160px] text-center bg-[#1a1a25] px-4 py-2 rounded-xl border border-gray-800">
            {monthName} {year}
          </span>
          <button onClick={nextMonth} className="p-2.5 rounded-xl bg-[#1a1a25] border border-gray-800 hover:border-blue-500/50 hover:bg-blue-500/10 transition">
            <ChevronRight size={18} />
          </button>
          <button onClick={goToToday} className="ml-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-gradient-to-r from-blue-500/20 to-purple-500/20 text-blue-300 border border-blue-500/30 hover:from-blue-500/30 hover:to-purple-500/30 transition">
            Today
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="relative rounded-3xl p-[1px] bg-gradient-to-br from-blue-500/30 via-purple-500/20 to-transparent mb-8">
        <div className="bg-[#14141f] rounded-3xl p-4 md:p-6">
          <div className="grid grid-cols-7 gap-2 text-center text-xs md:text-sm text-gray-500 mb-3">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-2 font-semibold uppercase tracking-wider">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: firstDay }).map((_, i) => (
              <div key={`empty-${i}`} className="min-h-[84px] md:min-h-[110px]" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1
              const dayTasks = tasksForDay(day)
              const today = isToday(day)
              const selected = selectedDay === day

              return (
                <button
                  key={day}
                  onClick={() => setSelectedDay(day)}
                  className={`group min-h-[84px] md:min-h-[110px] rounded-2xl border p-2 text-left transition-all duration-200 relative overflow-hidden ${
                    selected
                      ? 'border-purple-500 bg-gradient-to-br from-purple-500/20 to-pink-500/10 ring-2 ring-purple-500/40 shadow-[0_0_20px_rgba(168,85,247,0.25)]'
                      : today
                      ? 'border-blue-500 bg-gradient-to-br from-blue-500/20 to-cyan-500/5 shadow-[0_0_15px_rgba(59,130,246,0.2)]'
                      : 'border-gray-800/80 bg-[#0f0f17]/80 hover:border-gray-600 hover:bg-gray-800/40 hover:-translate-y-0.5'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs md:text-sm font-bold ${
                        today ? 'text-blue-400' : selected ? 'text-purple-300' : 'text-gray-400 group-hover:text-white transition'
                      }`}
                    >
                      {day}
                    </span>
                    {dayTasks.length > 0 && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-semibold">
                        {dayTasks.length}
                      </span>
                    )}
                  </div>

                  <div className="mt-1.5 space-y-1">
                    {dayTasks.slice(0, 2).map((t) => (
                      <div
                        key={t.id}
                        className={`text-[10px] truncate px-2 py-0.5 rounded-md font-medium border-l-2 ${
                          t.completed
                            ? 'bg-green-500/10 text-green-400 border-green-500 line-through'
                            : t.priority === 'high'
                            ? 'bg-red-500/10 text-red-300 border-red-500'
                            : t.priority === 'medium'
                            ? 'bg-yellow-500/10 text-yellow-300 border-yellow-500'
                            : 'bg-blue-500/10 text-blue-300 border-blue-500'
                        }`}
                      >
                        {t.title}
                      </div>
                    ))}
                    {dayTasks.length > 2 && (
                      <p className="text-[10px] text-gray-500 pl-1">
                        +{dayTasks.length - 2} more
                      </p>
                    )}
                  </div>

                  {/* Bottom status dots */}
                  {dayTasks.length > 0 && (
                    <div className="absolute bottom-1.5 right-2 flex gap-1">
                      {dayTasks.slice(0, 3).map((t) => (
                        <span
                          key={t.id}
                          className={`w-1.5 h-1.5 rounded-full bg-gradient-to-r ${getPriorityGradient(t.priority)}`}
                        />
                      ))}
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Selected Day Details */}
      {selectedDay && (
        <div className="rounded-2xl p-[1px] bg-gradient-to-r from-purple-500/30 to-blue-500/20">
          <div className="bg-[#14141f] rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                📌 {monthName} {selectedDay}, {year}
              </h2>
              <Link href="/tasks" className="flex items-center gap-1 text-sm text-blue-400 hover:text-blue-300 transition">
                <Plus size={16} /> Manage Tasks
              </Link>
            </div>

            {selectedTasks.length === 0 ? (
              <p className="text-gray-500 text-sm">Walay tasks nga due sa adlaw nga ito.</p>
            ) : (
              <div className="space-y-3">
                {selectedTasks.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between bg-[#0f0f17] border border-gray-800 rounded-xl p-4 hover:border-purple-500/40 transition"
                  >
                    <div>
                      <p className={`font-medium ${t.completed ? 'line-through text-gray-500' : 'text-white'}`}>
                        {t.title}
                      </p>
                      <p className="text-xs text-gray-500 capitalize">Priority: {t.priority}</p>
                    </div>
                    <span
                      className={`text-xs px-3 py-1 rounded-full font-medium ${
                        t.completed
                          ? 'bg-green-500/15 text-green-400 border border-green-500/30'
                          : 'bg-yellow-500/15 text-yellow-400 border border-yellow-500/30'
                      }`}
                    >
                      {t.completed ? 'Completed' : 'Pending'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}