'use client'

import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Users, ArrowLeft, Copy, Loader2 } from 'lucide-react'

export default function OnlineChessLobby() {
  const [code, setCode] = useState('')
  const [creating, setCreating] = useState(false)
  const [joining, setJoining] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [minutes, setMinutes] = useState(0)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) setUser(data.user)
      else router.push('/login')
    })
  }, [router, supabase])

  const generateCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    let result = ''
    for (let i = 0; i < 5; i++) result += chars[Math.floor(Math.random() * chars.length)]
    return result
  }

  const createGame = async () => {
    if (!user) return
    setCreating(true)
    const newCode = generateCode()

    const { error } = await supabase.from('chess_games').insert([
      { code: newCode, white_player_id: user.id, status: 'waiting', time_limit: minutes || null, white_ms: minutes ? minutes * 60000 : null, black_ms: minutes ? minutes * 60000 : null }
    ])

    if (error) {
      toast.error('Failed to create game')
      setCreating(false)
      return
    }

    toast.success(`Game created! Code: ${newCode}`)
    router.push(`/games/chess/online/${newCode}`)
  }

  const joinGame = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!code.trim() || !user) return
    setJoining(true)

    const { data: game, error } = await supabase
      .from('chess_games')
      .select('*')
      .eq('code', code.trim().toUpperCase())
      .single()

    if (error || !game) {
      toast.error('Game not found')
      setJoining(false)
      return
    }

    if (game.status !== 'waiting') {
      toast.error('Game already in progress or finished')
      setJoining(false)
      return
    }

    if (game.white_player_id === user.id) {
      router.push(`/games/chess/online/${game.code}`)
      return
    }

    const { data: joined, error: updateError } = await supabase
      .from('chess_games')
      .update({ black_player_id: user.id, status: 'playing', updated_at: new Date().toISOString() })
      .eq('code', game.code)
      .select()

    if (updateError || !joined?.length) {
      toast.error('Failed to join game')
      setJoining(false)
      return
    }

    router.push(`/games/chess/online/${game.code}`)
  }

  return (
    <div className="max-w-2xl mx-auto">
      <button onClick={() => router.push('/games')} className="flex items-center gap-2 text-sm text-gray-400 hover:text-white mb-6 transition">
        <ArrowLeft size={16} /> Back to Games
      </button>

      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/30">
          <Users className="text-purple-400" size={28} />
        </div>
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
            Online Chess
          </h1>
          <p className="text-gray-500 text-sm">Play with a friend using a room code</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Create */}
        <div className="bg-[#1a1a25]/60 backdrop-blur-xl border border-white/5 rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-white mb-2">Create New Game</h2>
          <p className="text-sm text-gray-400 mb-4">You play as White. Share the code with your friend.</p>
          <select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className="w-full mb-3 bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white text-sm">
            <option value={0}>Walay timer</option>
            <option value={5}>5 minutos</option>
            <option value={10}>10 minutos</option>
          </select>
          <button
            onClick={createGame}
            disabled={creating}
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white px-6 py-3 rounded-xl font-semibold transition shadow-lg shadow-purple-500/20 disabled:opacity-50"
          >
            {creating ? <Loader2 className="animate-spin" size={18} /> : <Plus size={18} />}
            {creating ? 'Creating...' : 'Create Game'}
          </button>
        </div>

        {/* Join */}
        <div className="bg-[#1a1a25]/60 backdrop-blur-xl border border-white/5 rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-white mb-2">Join Game</h2>
          <p className="text-sm text-gray-400 mb-4">Enter the room code to join as Black.</p>
          <form onSubmit={joinGame} className="space-y-3">
            <input
              type="text"
              placeholder="Enter code (e.g. ABC12)"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              maxLength={5}
              className="w-full bg-[#0f0f17] border border-gray-700 p-3 rounded-xl text-white text-center text-lg font-mono tracking-widest focus:outline-none focus:border-purple-500/50"
            />
            <button
              type="submit"
              disabled={joining || code.length !== 5}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700 text-white px-6 py-3 rounded-xl font-semibold transition shadow-lg shadow-blue-500/20 disabled:opacity-50"
            >
              {joining ? <Loader2 className="animate-spin" size={18} /> : <Users size={18} />}
              {joining ? 'Joining...' : 'Join Game'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
