'use client'

import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

type Note = {
  id: string
  title: string
  content: string | null
  tags: string[] | null
  created_at: string
}

export default function Notes() {
  const [notes, setNotes] = useState<Note[]>([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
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
        .from('notes')
        .select('*')
        .order('created_at', { ascending: false })

      if (!error && data) setNotes(data)
      setLoading(false)
    }
    fetchData()
  }, [router, supabase])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    const tagsArray = tags.split(',').map((t) => t.trim()).filter(Boolean)

    if (editingId) {
      const { data, error } = await supabase
        .from('notes')
        .update({ title, content, tags: tagsArray })
        .eq('id', editingId)
        .select()
        .single()

      if (error) {
        toast.error('Failed to update note')
        return
      }
      if (data) {
        setNotes(notes.map((n) => (n.id === editingId ? data : n)))
        setEditingId(null)
        setTitle('')
        setContent('')
        setTags('')
        toast.success('Note updated!')
      }
    } else {
      const { data, error } = await supabase
        .from('notes')
        .insert([{ title, content, tags: tagsArray, user_id: user.id }])
        .select()
        .single()

      if (error) {
        toast.error('Failed to create note')
        return
      }
      if (data) {
        setNotes([data, ...notes])
        setTitle('')
        setContent('')
        setTags('')
        toast.success('Note created!')
      }
    }
  }

  const handleEdit = (note: Note) => {
    setEditingId(note.id)
    setTitle(note.title)
    setContent(note.content || '')
    setTags(note.tags ? note.tags.join(', ') : '')
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    setTitle('')
    setContent('')
    setTags('')
  }

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('notes').delete().eq('id', id)
    if (error) {
      toast.error('Failed to delete note')
      return
    }
    setNotes(notes.filter((n) => n.id !== id))
    toast.success('Note deleted!')
  }

  const allTags = Array.from(new Set(notes.flatMap((n) => n.tags || [])))

  const filteredNotes = notes
    .filter((n) => filterTag === 'all' || (n.tags && n.tags.includes(filterTag)))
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
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
            📝 Notes
          </h1>
          <p className="text-gray-400 text-sm mt-1">Write and organize your thoughts</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-[#1a1a25] border border-gray-800 p-6 rounded-2xl space-y-4 mb-8">
        <h2 className="text-lg font-semibold text-gray-200">
          {editingId ? '✏️ Edit Note' : '➕ Add New Note'}
        </h2>
        <input
          type="text"
          placeholder="Note Title..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
          required
        />
        <textarea
          placeholder="Write your note here..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
          rows={3}
        />
        <input
          type="text"
          placeholder="Tags (comma-separated, e.g., work, ideas)"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          className="w-full bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
        />
        <div className="flex gap-3">
          <button
            type="submit"
            className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white px-6 py-2.5 rounded-xl font-semibold transition"
          >
            {editingId ? 'Save Changes' : 'Add Note'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={handleCancelEdit}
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
          className="bg-[#1a1a25] border border-gray-700 p-2.5 rounded-xl text-white text-sm focus:outline-none focus:border-blue-500"
        >
          <option value="all">All Tags</option>
          {allTags.map((tag) => (
            <option key={tag} value={tag}>#{tag}</option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest')}
          className="bg-[#1a1a25] border border-gray-700 p-2.5 rounded-xl text-white text-sm focus:outline-none focus:border-blue-500"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filteredNotes.length === 0 && (
          <p className="text-gray-500 col-span-2 text-center py-8">
            {filterTag === 'all' ? 'Wala pa kay notes. Maghimo og una! 🚀' : 'Walay notes nga naay tag nga ito.'}
          </p>
        )}
        {filteredNotes.map((note) => (
          <div
            key={note.id}
            className="bg-[#1a1a25] border border-gray-800 p-5 rounded-2xl hover:border-blue-500/50 transition flex flex-col justify-between"
          >
            <div>
              <div className="flex justify-between items-start gap-4">
                <h2 className="text-xl font-semibold text-white">{note.title}</h2>
                <div className="flex gap-2 shrink-0">
                  <button onClick={() => handleEdit(note)} className="text-blue-400 text-sm hover:underline">
                    Edit
                  </button>
                  <button onClick={() => handleDelete(note.id)} className="text-red-400 text-sm hover:underline">
                    Delete
                  </button>
                </div>
              </div>
              {note.content && (
                <p className="mt-3 text-gray-300 text-sm whitespace-pre-wrap">{note.content}</p>
              )}
            </div>
            {note.tags && note.tags.length > 0 && (
              <div className="mt-4 flex gap-2 flex-wrap">
                {note.tags.map((tag, i) => (
                  <button
                    key={i}
                    onClick={() => setFilterTag(tag)}
                    className="text-xs bg-blue-500/10 text-blue-300 border border-blue-500/20 px-2.5 py-1 rounded-full hover:bg-blue-500/20 transition"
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