'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { disablePush } from '@/lib/push'
import { useEffect, useState } from 'react'
import {
  LayoutDashboard, FileText, CheckSquare, Bookmark, LogOut,
  Search, Menu, X, Calendar, Target, BookOpen, Flame,
  ChefHat, User, Wallet, Gamepad2, Disc3, ImageIcon, Drama, Calculator, MessageCircle
} from 'lucide-react'
import SearchModal from './SearchModal'

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const [name, setName] = useState('')
  const [avatar, setAvatar] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: profile } = await supabase
        .from('profiles')
        .select('display_name, avatar_url')
        .eq('id', user.id)
        .single()

      setName(profile?.display_name || user.email || '')
      setAvatar(profile?.avatar_url || '')
    }
    fetchProfile()
  }, [supabase])

  // Unread message count, updated live
  useEffect(() => {
    const client = createClient()
    let channel: ReturnType<typeof client.channel> | null = null
    let stopped = false
    const start = async () => {
      const { data: { user } } = await client.auth.getUser()
      if (!user || stopped) return
      const count = async () => {
        const { count } = await client.from('messages').select('id', { count: 'exact', head: true })
          .eq('recipient_id', user.id).is('read_at', null)
        if (!stopped) setUnread(count || 0)
      }
      channel = client.channel(`unread-${user.id}-${Date.now()}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: `recipient_id=eq.${user.id}` }, count)
        .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, count)
        .subscribe((status) => { if (status === 'SUBSCRIBED') count() })
      count()
    }
    start()
    return () => {
      stopped = true
      if (channel) client.removeChannel(channel)
    }
  }, [])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  const handleLogout = async () => {
    await disablePush(supabase).catch(() => {})
    await supabase.auth.signOut()
    router.push('/')
  }

  const navItems = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: 'https://joke-forge.vercel.app', label: 'JokeForge', icon: Drama },
    { href: '/messages', label: 'Messages', icon: MessageCircle },
    { href: '/notes', label: 'Notes', icon: FileText },
    { href: '/tasks', label: 'Tasks', icon: CheckSquare },
    { href: '/bookmarks', label: 'Bookmarks', icon: Bookmark },
    { href: '/calendar', label: 'Calendar', icon: Calendar },
    { href: '/goals', label: 'Goals', icon: Target },
    { href: '/journal', label: 'Journal', icon: BookOpen },
    { href: '/habits', label: 'Habits', icon: Flame },
    { href: '/recipes', label: 'Recipes', icon: ChefHat },
    { href: '/expenses', label: 'Expenses', icon: Wallet },
    { href: 'https://calc-loan.sevengigs.online', label: 'Loan Calculator', icon: Calculator },
    { href: '/games', label: 'Games', icon: Gamepad2 },
    { href: '/music', label: 'Music', icon: Disc3 },
    { href: '/gallery', label: 'Gallery', icon: ImageIcon },
    { href: '/profile', label: 'Profile', icon: User },
  ]

  return (
    <>
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="md:hidden fixed top-4 left-4 z-50 bg-[#1a1a25] border border-gray-800 p-2 rounded-xl text-white"
      >
        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        {unread > 0 && !mobileOpen && <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-red-500" />}
      </button>

      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/60 z-30"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`w-64 bg-[#14141f] border-r border-gray-800 h-screen overflow-y-auto p-6 flex flex-col justify-between fixed left-0 top-0 z-40 transition-transform duration-300 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div>
          <div className="mb-8">
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
              Life OS
            </h1>
            <p className="text-xs text-gray-500 mt-1">All-in-One Dashboard</p>
          </div>

          <button
            onClick={() => setSearchOpen(true)}
            className="w-full flex items-center justify-between bg-[#1a1a25] border border-gray-800 hover:border-gray-700 px-3 py-2.5 rounded-xl text-sm text-gray-400 mb-6 transition"
          >
            <span className="flex items-center gap-2">
              <Search size={16} /> Search...
            </span>
            <kbd className="text-[10px] bg-gray-800 px-1.5 py-0.5 rounded text-gray-400">Ctrl K</kbd>
          </button>

          <nav className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon
              const active = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition ${
                    active
                      ? 'bg-gradient-to-r from-blue-500/20 to-purple-500/20 text-white border border-blue-500/30 shadow-[0_0_15px_rgba(59,130,246,0.25)]'
                      : 'text-gray-400 hover:bg-gray-800/50 hover:text-white'
                  }`}
                >
                  <Icon size={18} />
                  <span className="font-medium text-sm">{item.label}</span>
                  {item.href === '/messages' && unread > 0 && (
                    <span className="ml-auto min-w-5 h-5 px-1.5 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center">{unread > 99 ? '99+' : unread}</span>
                  )}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="border-t border-gray-800 pt-4 flex-shrink-0">
          <div className="flex items-center gap-3 mb-3">
            {avatar ? (
              <img src={avatar} alt="Avatar" className="w-9 h-9 rounded-full object-cover border border-blue-500/40" />
            ) : (
              <div className="w-9 h-9 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-sm font-bold text-white">
                {name ? name[0].toUpperCase() : '?'}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs text-gray-500 uppercase tracking-wider">Logged in as</p>
              <p className="text-sm text-gray-300 truncate">{name}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-sm text-red-400 hover:text-red-300 transition"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </aside>

      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  )
}