'use client'

import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import { Search, FileText, CheckSquare, Bookmark, X, ChefHat, Wallet, Disc3, ImageIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'

type SearchResult = {
  id: string
  type: 'note' | 'task' | 'bookmark' | 'recipe' | 'expense' | 'music' | 'gallery'
  title: string
  subtitle?: string
  url?: string
}

export default function SearchModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    if (!isOpen) {
      setQuery('')
      setResults([])
    }
  }, [isOpen])

  useEffect(() => {
    const search = async () => {
      if (!query.trim()) {
        setResults([])
        return
      }
      setLoading(true)
      const q = `%${query}%`

      const [notes, tasks, bookmarks, recipes, expenses, music, gallery] = await Promise.all([
        supabase.from('notes').select('id, title, content').ilike('title', q).limit(5),
        supabase.from('tasks').select('id, title, description').ilike('title', q).limit(5),
        supabase.from('bookmarks').select('id, title, url').ilike('title', q).limit(5),
        supabase.from('recipes').select('id, title, ingredients').ilike('title', q).limit(5),
        supabase.from('expenses').select('id, title, category').ilike('title', q).limit(5),
        supabase.from('music').select('id, title, artist').ilike('title', q).limit(5),
        supabase.from('gallery').select('id, caption, image_url').or(`caption.ilike.${q}`).limit(5),
      ])

      const combined: SearchResult[] = [
        ...(notes.data || []).map((n) => ({ id: n.id, type: 'note' as const, title: n.title, subtitle: n.content || 'Note' })),
        ...(tasks.data || []).map((t) => ({ id: t.id, type: 'task' as const, title: t.title, subtitle: t.description || 'Task' })),
        ...(bookmarks.data || []).map((b) => ({ id: b.id, type: 'bookmark' as const, title: b.title, subtitle: b.url, url: b.url })),
        ...(recipes.data || []).map((r) => ({ id: r.id, type: 'recipe' as const, title: r.title, subtitle: r.ingredients || 'Recipe' })),
        ...(expenses.data || []).map((e) => ({ id: e.id, type: 'expense' as const, title: e.title, subtitle: e.category || 'Expense' })),
        ...(music.data || []).map((m) => ({ id: m.id, type: 'music' as const, title: m.title, subtitle: m.artist || 'Music' })),
        ...(gallery.data || []).map((g) => ({ id: g.id, type: 'gallery' as const, title: g.caption || 'Gallery photo', subtitle: 'Photo', url: g.image_url })),
      ]
      setResults(combined)
      setLoading(false)
    }

    const timeout = setTimeout(search, 300)
    return () => clearTimeout(timeout)
  }, [query, supabase])

  if (!isOpen) return null

  const handleSelect = (r: SearchResult) => {
    if (r.type === 'bookmark' && r.url) window.open(r.url, '_blank')
    else if (r.type === 'recipe') router.push('/recipes')
    else if (r.type === 'expense') router.push('/expenses')
    else if (r.type === 'music') router.push('/music')
    else if (r.type === 'gallery') router.push('/gallery')
    else router.push(`/${r.type}s`)
    onClose()
  }

  const getIcon = (type: string) => {
    if (type === 'note') return <FileText size={18} className="text-blue-400" />
    if (type === 'task') return <CheckSquare size={18} className="text-green-400" />
    if (type === 'recipe') return <ChefHat size={18} className="text-orange-400" />
    if (type === 'expense') return <Wallet size={18} className="text-emerald-400" />
    if (type === 'music') return <Disc3 size={18} className="text-purple-400" />
    if (type === 'gallery') return <ImageIcon size={18} className="text-pink-400" />
    return <Bookmark size={18} className="text-orange-400" />
  }

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[9999] flex items-start justify-center pt-24 px-4" onClick={onClose}>
      <div className="bg-[#1a1a25] border border-gray-700 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 p-4 border-b border-gray-800">
          <Search size={20} className="text-gray-400" />
          <input
            autoFocus
            type="text"
            placeholder="Search notes, tasks, bookmarks, recipes, expenses, music, gallery..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="bg-transparent flex-1 text-white placeholder-gray-500 focus:outline-none"
          />
          <button onClick={onClose} className="text-gray-500 hover:text-white">
            <X size={20} />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {loading && <p className="text-center text-gray-500 py-4 text-sm">Searching...</p>}
          {!loading && query && results.length === 0 && (
            <p className="text-center text-gray-500 py-4 text-sm">No results found.</p>
          )}
          {results.map((r) => (
            <button
              key={`${r.type}-${r.id}`}
              onClick={() => handleSelect(r)}
              className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-800/70 text-left transition"
            >
              {getIcon(r.type)}
              <div className="flex-1 min-w-0">
                <p className="text-white font-medium truncate">{r.title}</p>
                {r.subtitle && <p className="text-gray-400 text-xs truncate">{r.subtitle}</p>}
              </div>
              <span className="text-[10px] uppercase text-gray-500 border border-gray-700 px-2 py-0.5 rounded">
                {r.type}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
