'use client'

import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { User } from 'lucide-react'

export default function ProfilePage() {
  const [user, setUser] = useState<any>(null)
  const [displayName, setDisplayName] = useState('')
  const [bio, setBio] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      setUser(user)

      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      if (data) {
        setDisplayName(data.display_name || '')
        setBio(data.bio || '')
        setAvatarUrl(data.avatar_url || '')
      }
      setLoading(false)
    }
    fetchProfile()
  }, [router, supabase])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase
      .from('profiles')
      .upsert({
        id: user.id,
        display_name: displayName,
        bio,
        avatar_url: avatarUrl,
        updated_at: new Date().toISOString(),
      })

    if (error) { toast.error('Failed to save profile'); return }
    toast.success('Profile updated! 🎉')
  }

  if (loading) return <div className="p-8 text-white">Loading...</div>

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <User className="text-blue-400" size={32} />
        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
          Profile
        </h1>
      </div>

      <div className="bg-[#1a1a25] border border-gray-800 p-6 rounded-2xl mb-6 flex items-center gap-4">
        {avatarUrl ? (
          <img src={avatarUrl} alt="Avatar" className="w-16 h-16 rounded-full object-cover border border-gray-700" />
        ) : (
          <div className="w-16 h-16 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-2xl font-bold">
            {displayName ? displayName[0].toUpperCase() : user.email[0].toUpperCase()}
          </div>
        )}
        <div>
          <p className="text-lg font-semibold text-white">{displayName || 'No display name'}</p>
          <p className="text-sm text-gray-400">{user.email}</p>
          {bio && <p className="text-sm text-gray-500 mt-1">{bio}</p>}
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-[#1a1a25] border border-gray-800 p-6 rounded-2xl space-y-4">
        <div>
          <label className="text-sm text-gray-400 block mb-1">Display Name</label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="e.g., Gene"
            className="w-full bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white"
          />
        </div>

        <div>
          <label className="text-sm text-gray-400 block mb-1">Bio</label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Short description about you..."
            className="w-full bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white"
            rows={3}
          />
        </div>

        <div>
          <label className="text-sm text-gray-400 block mb-1">Avatar URL (optional)</label>
          <input
            type="url"
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            placeholder="https://example.com/avatar.png"
            className="w-full bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white"
          />
        </div>

        <button
          type="submit"
          className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white px-6 py-2.5 rounded-xl font-semibold transition"
        >
          Save Profile
        </button>
      </form>
    </div>
  )
}
