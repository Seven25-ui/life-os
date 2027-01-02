'use client'

import { useOnlineUsers } from '@/components/OnlineUsersProvider'
import { createClient } from '@/lib/supabase'
import { useRouter, useParams } from 'next/navigation'
import { useEffect, useState, useRef } from 'react'
import { Chess } from 'chess.js'
import { toast } from 'sonner'
import { Copy, Check, Loader2, ArrowLeft } from 'lucide-react'

const FILES = 'abcdefgh'
const GLYPH: Record<string, string> = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' }

export default function OnlineChessGame() {
  const params = useParams()
  const code = params.code as string
  const router = useRouter()
  const supabase = createClient()

  const [game, setGame] = useState<any>(null)
  const [chess] = useState(new Chess())
  const [fen, setFen] = useState(chess.fen())
  const [user, setUser] = useState<any>(null)
  const [myColor, setMyColor] = useState<'white' | 'black' | null>(null)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [status, setStatus] = useState('waiting')
  const [selected, setSelected] = useState<string | null>(null)

  const [profiles, setProfiles] = useState<Record<string, { display_name: string | null; avatar_url: string | null }>>({})

  const [online, setOnline] = useState<string[]>([])

  const [now, setNow] = useState(Date.now())
  const [confirmResign, setConfirmResign] = useState(false)
  const [friends, setFriends] = useState<{ id: string; display_name: string | null; avatar_url: string | null }[]>([])
  const appOnline = useOnlineUsers()
  const [invited, setInvited] = useState<string[]>([])

  const channelRef = useRef<any>(null)

  useEffect(() => {
    let cancelled = false

    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      setUser(user)

      let { data, error } = await supabase
        .from('chess_games')
        .select('*')
        .eq('code', code)
        .single()

      if (cancelled) return

      if (error || !data) {
        toast.error('Game not found')
        router.push('/games/chess/online')
        return
      }

      // opening the link of a waiting game joins it as Black
      if (data.status === 'waiting' && !data.black_player_id && data.white_player_id !== user.id) {
        const { data: joined } = await supabase
          .from('chess_games')
          .update({ black_player_id: user.id, status: 'playing', updated_at: new Date().toISOString() })
          .eq('code', code)
          .eq('status', 'waiting')
          .select()
        if (cancelled) return
        if (joined?.[0]) data = joined[0]
      }

      setGame(data)
      setFen(data.fen)
      setStatus(data.status)

      if (data.white_player_id === user.id) setMyColor('white')
      else if (data.black_player_id === user.id) setMyColor('black')
      else {
        toast.error('You are not a player in this game')
        router.push('/games/chess/online')
        return
      }

      chess.load(data.fen)
      setLoading(false)

      const sync = (row: any) => {
        setMyColor(row.white_player_id === user.id ? 'white' : 'black')
        setGame(row)
        chess.load(row.fen)
        setFen(row.fen)
        setStatus(row.status)
        setSelected(null)
      }

      channelRef.current = supabase
        .channel(`chess-${code}-${Date.now()}`)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'chess_games', filter: `code=eq.${code}` }, (payload) => {
          const updated = payload.new as any
          sync(updated)
          if (updated.status === 'finished' && updated.winner) {
            toast.success(`${updated.winner === 'white' ? 'White' : 'Black'} wins!`)
          }
        })
        .subscribe(async (state) => {
          if (state !== 'SUBSCRIBED') return
          const { data: latest } = await supabase.from('chess_games').select('*').eq('code', code).single()
          if (latest && !cancelled) sync(latest)
        })
    }
    init()

    return () => {
      cancelled = true
      if (channelRef.current) supabase.removeChannel(channelRef.current)
    }
  }, [code, router, supabase, chess])

  const whiteId: string | undefined = game?.white_player_id
  const blackId: string | undefined = game?.black_player_id

  useEffect(() => {
    const ids = [whiteId, blackId].filter(Boolean) as string[]
    if (!ids.length) return
    supabase.from('profiles').select('id, display_name, avatar_url').in('id', ids).then(({ data }) => {
      if (data) setProfiles(Object.fromEntries(data.map((p: any) => [p.id, p])))
    })
  }, [whiteId, blackId, supabase])

  const userId: string | undefined = user?.id

  useEffect(() => {
    if (!userId) return
    const room = supabase.channel(`presence-chess-${code}`, { config: { presence: { key: userId } } })
    room
      .on('presence', { event: 'sync' }, () => setOnline(Object.keys(room.presenceState())))
      .subscribe(async (state) => {
        if (state === 'SUBSCRIBED') await room.track({ at: Date.now() })
      })
    return () => { supabase.removeChannel(room) }
  }, [userId, code, supabase])

  const playerCard = (id: string | undefined, label: string) => {
    const person = id ? profiles[id] : undefined
    const name = !id ? 'Waiting...' : person?.display_name || 'Player'
    const isOnline = !!id && online.includes(id)
    const theirTurn = !!id && status === 'playing' && (chess.turn() === 'w' ? whiteId : blackId) === id
    return (
      <div className="flex items-center gap-3 py-2">
        <div className="relative shrink-0">
        {person?.avatar_url ? (
          <img src={person.avatar_url} alt="" className="w-10 h-10 rounded-full object-cover border border-purple-500/40" />
        ) : (
          <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-300 font-bold">
            {id ? name.charAt(0).toUpperCase() : '?'}
          </div>
        )}
        {id && (
          <span
            title={isOnline ? 'Online' : 'Offline'}
            className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-[#1a1a25] ${isOnline ? 'bg-green-500' : 'bg-gray-500'}`}
          />
        )}
        </div>
        <div>
          <p className="text-sm font-semibold text-white">{name}</p>
          <p className="text-xs text-gray-500">{label}</p>
        </div>
        {game?.time_limit && (
          <span className="ml-auto font-mono text-lg text-white">
            {(() => {
              const s = Math.ceil(timeLeft(id && id === blackId ? 'black' : 'white') / 1000)
              return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
            })()}
          </span>
        )}
        {theirTurn && (
          <span className={`${game?.time_limit ? 'ml-3' : 'ml-auto'} text-sm text-purple-300 animate-pulse`}>
            {id === userId ? 'Your turn' : isOnline ? 'Thinking...' : 'Away'}
          </span>
        )}
      </div>
    )
  }

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (status !== 'waiting' || !userId) return
    supabase.from('profiles').select('id, display_name, avatar_url').neq('id', userId).limit(100).then(({ data }) => setFriends(data || []))
  }, [status, userId, supabase])

  const timeLeft = (color: 'white' | 'black') => {
    const ms = game?.[`${color}_ms`] ?? 0
    const running = status === 'playing' && game?.turn_started_at && (fen.split(' ')[1] === 'w') === (color === 'white')
    return Math.max(0, ms - (running ? now - new Date(game.turn_started_at).getTime() : 0))
  }

  const finish = async (winner: 'white' | 'black') => {
    const { data } = await supabase.from('chess_games')
      .update({ status: 'finished', winner, turn_started_at: null })
      .eq('code', code).eq('status', 'playing').select()
    if (data?.[0]) { setGame(data[0]); setStatus('finished') }
  }

  const flagged = status === 'playing' && game?.time_limit
    ? timeLeft('white') === 0 ? 'black' : timeLeft('black') === 0 ? 'white' : null
    : null
  useEffect(() => {
    if (flagged) finish(flagged)
  }, [flagged])

  const rematch = async () => {
    const ms = game.time_limit ? game.time_limit * 60000 : null
    const { data } = await supabase.from('chess_games')
      .update({
        fen: new Chess().fen(), status: 'playing', winner: null, last_move: null, turn_started_at: null,
        white_ms: ms, black_ms: ms, white_player_id: game.black_player_id, black_player_id: game.white_player_id,
      })
      .eq('code', code).eq('status', 'finished').select()
    if (!data?.length) toast.error('Wala na-rematch')
  }

  const callPush = async (path: string, body: object) => {
    const { data } = await supabase.auth.getSession()
    await fetch(path, {
      method: 'POST',
      headers: { authorization: `Bearer ${data.session?.access_token}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }).catch(() => {})
  }

  const invite = async (id: string) => {
    const content = `Dula ta og chess! Code: ${code} ${window.location.href}`
    const { data, error } = await supabase.from('messages').insert({ recipient_id: id, content }).select().single()
    if (error) { toast.error('Wala na-send ang invite'); return }
    setInvited((old) => [...old, id])
    callPush('/api/push', { messageId: data.id })
  }

  const applyMove = async (from: string, to: string) => {
    if (status !== 'playing' || !myColor) {
      toast.error(status === 'waiting' ? 'Waiting for opponent...' : 'Game not active')
      return false
    }

    const turn = chess.turn() === 'w' ? 'white' : 'black'
    if (turn !== myColor) {
      toast.error('Not your turn')
      return false
    }

    try {
      chess.move({ from, to, promotion: 'q' })
    } catch {
      return false
    }

    const newFen = chess.fen()
    const oldFen = fen
    setFen(newFen)
    setSelected(null)

    let winner = null
    let newStatus = 'playing'
    if (chess.isCheckmate()) {
      winner = turn
      newStatus = 'finished'
    } else if (chess.isDraw() || chess.isStalemate()) {
      newStatus = 'finished'
    }

    const mine = `${turn}_ms`
    const clock = game.time_limit ? { [mine]: Math.round(timeLeft(turn)), turn_started_at: new Date().toISOString() } : {}

    const { data: saved, error } = await supabase
      .from('chess_games')
      .update({ fen: newFen, status: newStatus, winner, last_move: from + to, ...clock, updated_at: new Date().toISOString() })
      .eq('code', code)
      .select()

    if (error || !saved?.length) {
      chess.load(oldFen)
      setFen(oldFen)
      toast.error('Failed to sync move')
    } else {
      setGame(saved[0])
      setStatus(newStatus)
      const opponent = turn === 'white' ? blackId : whiteId
      if (opponent && !online.includes(opponent)) callPush('/api/push/turn', { code })
    }
    return true
  }

  const onSquareClick = async (sq: string) => {
    if (status !== 'playing' || !myColor) return
    if (chess.turn() !== (myColor === 'white' ? 'w' : 'b')) return

    const piece = chess.get(sq as any)
    if (selected) {
      if (selected === sq) { setSelected(null); return }
      const moved = await applyMove(selected, sq)
      if (!moved) {
        if (piece && piece.color === chess.turn()) setSelected(sq)
        else setSelected(null)
      }
    } else {
      if (piece && piece.color === chess.turn()) setSelected(sq)
    }
  }

  const copyCode = () => {
    navigator.clipboard.writeText(code)
    setCopied(true)
    toast.success('Code copied!')
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="animate-spin text-purple-400" size={32} />
      </div>
    )
  }

  const board = chess.board()
  const targets: string[] = selected ? chess.moves({ square: selected as any, verbose: true }).map((m) => m.to) : []
  const last: string[] = game?.last_move ? [game.last_move.slice(0, 2), game.last_move.slice(2, 4)] : []
  const squares = board.flatMap((row, y) =>
    row.map((p, x) => ({ p, x, y, sq: `${FILES[x]}${8 - y}` }))
  )
  const displaySquares = myColor === 'black' ? [...squares].reverse() : squares

  return (
    <div className="max-w-2xl mx-auto">
      <button onClick={() => router.push('/games/chess/online')} className="flex items-center gap-2 text-sm text-gray-400 hover:text-white mb-6 transition">
        <ArrowLeft size={16} /> Back to Lobby
      </button>

      <div className="bg-[#1a1a25]/60 backdrop-blur-xl border border-white/5 rounded-2xl p-4 mb-4 flex items-center justify-between">
        <div>
          <p className="text-xs text-gray-500">Room Code</p>
          <p className="text-2xl font-mono font-bold text-purple-400 tracking-widest">{code}</p>
        </div>
        <button onClick={copyCode} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-500/20 border border-purple-500/40 text-purple-300 text-sm hover:bg-purple-500/30 transition">
          {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy Code'}
        </button>
      </div>

      {status === 'waiting' && (
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-2xl p-4 mb-4 text-yellow-300 text-sm flex items-center gap-2">
          <Loader2 className="animate-spin" size={16} /> Waiting for opponent... Share the code!
        </div>
      )}

      <div className="bg-[#1a1a25]/60 backdrop-blur-xl border border-white/5 rounded-2xl p-4">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-gray-400">
            You play <span className="font-bold text-white capitalize">{myColor}</span>
          </p>
          <p className="text-sm text-gray-400">
            {status === 'finished' ? (game?.winner ? `${game.winner === 'white' ? 'White' : 'Black'} wins` : 'Draw') : chess.turn() === 'w' ? 'White to move' : 'Black to move'}
          </p>
        </div>

        {playerCard(myColor === 'white' ? blackId : whiteId, myColor === 'white' ? 'Opponent · Black' : 'Opponent · White')}

        <div className="grid grid-cols-8 w-full max-w-[480px] mx-auto overflow-hidden rounded-xl">
          {displaySquares.map(({ p, x, y, sq }) => {
            const isSelected = selected === sq
            const bg = isSelected ? '#a855f7' : last.includes(sq) ? '#cdd26a' : (x + y) % 2 ? '#b58863' : '#f0d9b5'
            return (
              <button
                key={sq}
                onClick={() => onSquareClick(sq)}
                className="relative flex items-center justify-center aspect-square text-3xl sm:text-4xl"
                style={{ background: bg }}
              >
                {targets.includes(sq) && (
                  <span className={`absolute rounded-full pointer-events-none ${p ? 'inset-1 border-4 border-black/30' : 'w-1/4 h-1/4 bg-black/30'}`} />
                )}
                {p && (
                  <span style={{ color: p.color === 'w' ? '#fff' : '#111', textShadow: p.color === 'w' ? '0 0 2px #000' : '0 0 1px #fff' }}>
                    {GLYPH[p.type] + '\uFE0E'}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {playerCard(myColor === 'white' ? whiteId : blackId, myColor === 'white' ? 'You · White' : 'You · Black')}

        {status === 'playing' && (
          <button
            onClick={() => confirmResign ? (setConfirmResign(false), finish(myColor === 'white' ? 'black' : 'white')) : setConfirmResign(true)}
            className="w-full mt-2 py-2 rounded-xl border border-red-500/40 text-red-300 text-sm"
          >
            {confirmResign ? 'Sigurado ka? I-click usab' : 'Resign'}
          </button>
        )}
        {status === 'finished' && (
          <button onClick={rematch} className="w-full mt-2 py-2 rounded-xl bg-purple-600 text-white text-sm font-semibold">
            Rematch (baylo og kolor)
          </button>
        )}
        {status === 'waiting' && friends.length > 0 && (
          <div className="mt-3">
            <p className="text-xs text-gray-500 mb-2">I-invite (online una)</p>
            <div className="max-h-64 overflow-y-auto space-y-2">
              {[...friends].sort((a, b) => Number(appOnline.includes(b.id)) - Number(appOnline.includes(a.id))).map((f) => (
                <div key={f.id} className="flex items-center gap-3">
                  <div className="relative shrink-0">
                    {f.avatar_url ? (
                      <img src={f.avatar_url} alt="" className="w-9 h-9 rounded-full object-cover" />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-300 font-bold">
                        {(f.display_name || 'P').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-[#1a1a25] ${appOnline.includes(f.id) ? 'bg-green-500' : 'bg-gray-500'}`} />
                  </div>
                  <p className="flex-1 min-w-0 truncate text-sm text-white">{f.display_name || 'Player'}</p>
                  <button onClick={() => invite(f.id)} disabled={invited.includes(f.id)} className="px-3 py-1.5 rounded-xl bg-purple-500/20 text-purple-200 text-sm disabled:opacity-50">
                    {invited.includes(f.id) ? '✓ Na-send' : 'Invite'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
