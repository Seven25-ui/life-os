'use client'

import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

type Bookmark = {
  id: string
  title: string
  url: string
  description: string | null
  tags: string[] | null
  created_at: string
}

export default function Bookmarks() {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [description, setDescription] = useState('')
  const [tags, setTags] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [filterTag, setFilterTag] = useState<string>('all')
  const [sortBy, setSortBy] = useState<'newest' | 'oldest'>('newest')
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
        .from('bookmarks')
        .select('*')
        .order('created_at', { ascending: false })

      if (!error && data) setBookmarks(data)
      setLoading(false)
    }
    fetchData()
  }, [router, supabase])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !url.trim()) return

    const tagsArray = tags.split(',').map(t => t.trim()).filter(Boolean)

    if (editingId) {
      const { data, error } = await supabase
        .from('bookmarks')
        .update({ title, url, description, tags: tagsArray })
        .eq('id', editingId)
        .select()
        .single()

      if (error) {
        toast.error('Failed to update bookmark')
        return
      }
      if (data) {
        setBookmarks(bookmarks.map(b => b.id === editingId ? data : b))
        resetForm()
        toast.success('Bookmark updated!')
      }
    } else {
      const { data, error } = await supabase
        .from('bookmarks')
        .insert([{ title, url, description, tags: tagsArray, user_id: user.id }])
        .select()
        .single()

      if (error) {
        toast.error('Failed to create bookmark')
        return
      }
      if (data) {
        setBookmarks([data, ...bookmarks])
        resetForm()
        toast.success('Bookmark created!')
      }
    }
  }

  const resetForm = () => {
    setEditingId(null)
    setTitle('')
    setUrl('')
    setDescription('')
    setTags('')
  }

  const handleEdit = (b: Bookmark) => {
    setEditingId(b.id)
    setTitle(b.title)
    setUrl(b.url)
    setDescription(b.description || '')
    setTags(b.tags ? b.tags.join(', ') : '')
  }

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('bookmarks').delete().eq('id', id)
    if (error) {
      toast.error('Failed to delete bookmark')
      return
    }
    setBookmarks(bookmarks.filter(b => b.id !== id))
    toast.success('Bookmark deleted!')
  }

  const allTags = Array.from(new Set(bookmarks.flatMap((b) => b.tags || [])))

  const filteredBookmarks = bookmarks
    .filter((b) => filterTag === 'all' || (b.tags && b.tags.includes(filterTag)))
    .sort((a, b) => {
      const dateA = new Date(a.created_at).getTime()
      const dateB = new Date(b.created_at).getTime()
      return sortBy === 'newest' ? dateB - dateA : dateA - dateB
    })

  if (loading) return <div className="p-8 text-white bg-[#0f0f17] min-h-screen">Loading...</div>

  return (
    <main className="min-h-screen bg-[#0f0f17] text-white p-8 max-w-5xl mx-auto">
      <div className="flex justify-between items-center mb-8 bg-[#1a1a25] p-6 rounded-2xl border border-gray-800">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">
            🔖 Bookmarks
          </h1>
          <p className="text-gray-400 text-sm mt-1">Save your favorite links</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-[#1a1a25] border border-gray-800 p-6 rounded-2xl space-y-4 mb-8">
        <h2 className="text-lg font-semibold text-gray-200">
          {editingId ? '✏️ Edit Bookmark' : '➕ Add New Bookmark'}
        </h2>
        <input
          type="text"
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500"
          required
        />
        <input
          type="url"
          placeholder="https://example.com"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className="w-full bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500"
          required
        />
        <input
          type="text"
          placeholder="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500"
        />
        <input
          type="text"
          placeholder="Tags (comma-separated)"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          className="w-full bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500"
        />
        <div className="flex gap-3">
          <button
            type="submit"
            className="bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 text-black px-6 py-2.5 rounded-xl font-semibold transition"
          >
            {editingId ? 'Save Changes' : 'Add Bookmark'}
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

      {/* Filter + Sort */}
      <div className="flex flex-wrap gap-3 mb-6">
        <select
          value={filterTag}
          onChange={(e) => setFilterTag(e.target.value)}
          className="bg-[#1a1a25] border border-gray-700 p-2.5 rounded-xl text-white text-sm focus:outline-none focus:border-orange-500"
        >
          <option value="all">All Tags</option>
          {allTags.map((tag) => (
            <option key={tag} value={tag}>#{tag}</option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest')}
          className="bg-[#1a1a25] border border-gray-700 p-2.5 rounded-xl text-white text-sm focus:outline-none focus:border-orange-500"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filteredBookmarks.length === 0 && (
          <p className="text-gray-500 col-span-2 text-center py-8">
            {filterTag === 'all' ? 'Wala pa kay bookmarks. 🚀' : 'Walay bookmarks nga naay tag nga ito.'}
          </p>
        )}
        {filteredBookmarks.map((b) => (
          <div
            key={b.id}
            className="bg-[#1a1a25] border border-gray-800 p-5 rounded-2xl hover:border-orange-500/40 transition flex flex-col justify-between"
          >
            <div>
              <div className="flex justify-between items-start gap-3">
                <a
                  href={b.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-lg font-semibold text-blue-400 hover:text-blue-300 underline break-all"
                >
                  {b.title} ↗
                </a>
                <div className="flex gap-3 shrink-0">
                  <button onClick={() => handleEdit(b)} className="text-blue-400 text-sm hover:underline">
                    Edit
                  </button>
                  <button onClick={() => handleDelete(b.id)} className="text-red-400 text-sm hover:underline">
                    Delete
                  </button>
                </div>
              </div>
              {b.description && (
                <p className="text-sm text-gray-300 mt-2">{b.description}</p>
              )}
            </div>
            {b.tags && b.tags.length > 0 && (
              <div className="mt-4 flex gap-2 flex-wrap">
                {b.tags.map((tag, i) => (
                  <button
                    key={i}
                    onClick={() => setFilterTag(tag)}
                    className="text-xs bg-orange-500/10 text-orange-300 border border-orange-500/20 px-2.5 py-1 rounded-full hover:bg-orange-500/20 transition"
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </main>
  )
}