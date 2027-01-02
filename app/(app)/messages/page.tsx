'use client'

import Backdrop from '@/components/Backdrop'
import { createClient } from '@/lib/supabase'
import { enablePush, pushSupported } from '@/lib/push'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { ArrowLeft, Ban, Bell, ImagePlus, MessageCircle, MoreHorizontal, Palette, Send, X } from 'lucide-react'

type Message = { id: string; sender_id: string; recipient_id: string; content: string; created_at: string; read_at?: string | null; image_path?: string | null; edited_at?: string | null }
type Person = { id: string; display_name: string | null; avatar_url: string | null }

type Reaction = { message_id: string; user_id: string; emoji: string }

const EMOJIS = ['👍', '❤️', '😂', '😮', '😢']
const PAGE = 50

const nameOf = (p?: Person) => p?.display_name || 'Walay ngalan'

function merge(old: Message[], incoming: Message[]) {
  const map = new Map(old.map((m) => [m.id, m]))
  incoming.forEach((m) => map.set(m.id, m))
  return [...map.values()].sort((a, b) => a.created_at.localeCompare(b.created_at))
}

// Chat themes: background and my bubble color
const THEMES = [
  { id: 'default', other: 'rgba(96,165,250,0.18)', name: 'Default', bg: 'transparent', bubble: '#2563eb', icon: '' },
  { id: 'dagat', other: 'rgba(34,211,238,0.18)', name: 'Dagat', bg: 'linear-gradient(160deg,#0b2a3f99,#06141f80)', bubble: 'linear-gradient(135deg,#0891b2,#2563eb)', icon: '🐠' },
  { id: 'sunset', other: 'rgba(251,146,60,0.18)', name: 'Sunset', bg: 'linear-gradient(160deg,#3b1a2f99,#1c0f2480)', bubble: 'linear-gradient(135deg,#c2410c,#be185d)', icon: '🌅' },
  { id: 'lasang', other: 'rgba(74,222,128,0.18)', name: 'Lasang', bg: 'linear-gradient(160deg,#10291d99,#07150f80)', bubble: 'linear-gradient(135deg,#15803d,#0f766e)', icon: '🌿' },
  { id: 'sakura', other: 'rgba(244,114,182,0.18)', name: 'Sakura', bg: 'linear-gradient(160deg,#3a1d3199,#1d0f1c80)', bubble: 'linear-gradient(135deg,#db2777,#9333ea)', icon: '🌸' },
  { id: 'gabii', other: 'rgba(167,139,250,0.18)', name: 'Gabii', bg: 'linear-gradient(160deg,#17153b99,#07060f80)', bubble: 'linear-gradient(135deg,#6d28d9,#4338ca)', icon: '✨' },
]

function dayLabel(iso: string) {
  const d = new Date(iso)
  const today = new Date()
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return 'Karon'
  if (d.toDateString() === yesterday.toDateString()) return 'Gahapon'
  return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })
}

// Pictures are private, so each one is shown through a temporary signed link
function ChatImage({ path, onLoad }: { path: string; onLoad: () => void }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    createClient().storage.from('chat-images').createSignedUrl(path, 3600)
      .then(({ data }) => { if (data) setUrl(data.signedUrl) })
  }, [path])
  if (!url) return <span className="block h-40 w-52 animate-pulse rounded-2xl bg-white/10" />
  return (
    <a href={url} target="_blank" rel="noreferrer">
      <img src={url} alt="Picture" onLoad={onLoad} className="max-h-64 max-w-full rounded-2xl object-cover" />
    </a>
  )
}

function Avatar({ person }: { person?: Person }) {
  return person?.avatar_url ? (
    <img src={person.avatar_url} alt="" className="w-10 h-10 shrink-0 rounded-full object-cover" />
  ) : (
    <span className="w-10 h-10 shrink-0 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center font-bold text-white">
      {nameOf(person)[0].toUpperCase()}
    </span>
  )
}

export default function MessagesPage() {
  const [supabase] = useState(() => createClient())
  const router = useRouter()
  const [me, setMe] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [people, setPeople] = useState<Record<string, Person>>({})
  const [active, setActive] = useState('')
  const [search, setSearch] = useState('')
  const [results, setResults] = useState<Person[]>([])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const [themes, setThemes] = useState<Record<string, string>>({})
  const [picking, setPicking] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [menu, setMenu] = useState('')
  const [askPush, setAskPush] = useState(false)
  const [editing, setEditing] = useState('')
  const [reactions, setReactions] = useState<Reaction[]>([])
  const [blocked, setBlocked] = useState<string[]>([])
  const [online, setOnline] = useState<string[]>([])
  const [typing, setTyping] = useState(false)
  const [noOlder, setNoOlder] = useState<Record<string, boolean>>({})
  const [loadingOlder, setLoadingOlder] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const typingChannel = useRef<ReturnType<typeof supabase.channel> | null>(null)
  const lastTypingSent = useRef(0)

  useEffect(() => {
    try { setThemes(JSON.parse(localStorage.getItem('chat-themes') || '{}')) } catch {}
  }, [])

  const remember = (list: Person[]) =>
    setPeople((old) => ({ ...old, ...Object.fromEntries(list.map((p) => [p.id, p])) }))

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('messages').select('*').order('created_at', { ascending: false }).limit(500)
    if (error) { toast.error('Dili ma-load ang messages'); return }
    setMessages((old) => merge(old, data as Message[]))
  }, [supabase])

  // Who am I? Also make sure I have a profile so others can find me.
  useEffect(() => {
    const start = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      await supabase.from('profiles').upsert(
        { id: user.id, display_name: `User-${user.id.slice(0, 6)}` },
        { onConflict: 'id', ignoreDuplicates: true }
      )
      setMe(user.id)
    }
    start()
  }, [supabase, router])

  // Realtime: new messages sent to me. Reload on (re)connect to fill gaps.
  useEffect(() => {
    if (!me) return
    load()
    const channel = supabase
      .channel(`messages-${me}`)
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `recipient_id=eq.${me}` },
        (payload) => setMessages((old) => merge(old, [payload.new as Message])))
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'messages', filter: `sender_id=eq.${me}` },
        (payload) => setMessages((old) => merge(old, [payload.new as Message])))
      // edits to messages sent to me
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'messages', filter: `recipient_id=eq.${me}` },
        (payload) => setMessages((old) => merge(old, [payload.new as Message])))
      // delete events cannot be filtered; they only carry the id
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' },
        (payload) => setMessages((old) => old.filter((m) => m.id !== payload.old.id)))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'message_reactions' },
        (payload) => {
          const r = (payload.eventType === 'DELETE' ? payload.old : payload.new) as Reaction
          setReactions((old) => {
            const rest = old.filter((x) => x.message_id !== r.message_id || x.user_id !== r.user_id)
            return payload.eventType === 'DELETE' ? rest : [...rest, r]
          })
        })
      .subscribe((status) => { if (status === 'SUBSCRIBED') load() })
    return () => { supabase.removeChannel(channel) }
  }, [me, supabase, load])

  useEffect(() => {
    if (!me) return
    supabase.from('blocks').select('blocked_id')
      .then(({ data }) => { if (data) setBlocked(data.map((b) => b.blocked_id)) })
  }, [me, supabase])

  // Who has Messages open right now
  useEffect(() => {
    if (!me) return
    const channel = supabase.channel('online', { config: { presence: { key: me } } })
    channel
      .on('presence', { event: 'sync' }, () => setOnline(Object.keys(channel.presenceState())))
      .subscribe((status) => { if (status === 'SUBSCRIBED') channel.track({}) })
    return () => { supabase.removeChannel(channel) }
  }, [me, supabase])

  // "nag-type..." is shared only between the two people in the open chat
  useEffect(() => {
    if (!me || !active) return
    let timer: ReturnType<typeof setTimeout>
    const channel = supabase.channel(`typing-${[me, active].sort().join('-')}`)
    channel
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (payload.from !== active) return
        clearTimeout(timer)
        setTyping(true)
        timer = setTimeout(() => setTyping(false), 3000)
      })
      .subscribe()
    typingChannel.current = channel
    lastTypingSent.current = 0
    return () => {
      clearTimeout(timer)
      setTyping(false)
      typingChannel.current = null
      supabase.removeChannel(channel)
    }
  }, [me, active, supabase])

  // Notifications: refresh the saved subscription if already allowed, otherwise offer a button
  useEffect(() => {
    if (!me || !pushSupported()) return
    if (Notification.permission === 'granted') enablePush(supabase).catch(() => setAskPush(true))
    else setAskPush(Notification.permission === 'default')
  }, [me, supabase])

  const turnOnPush = async () => {
    try {
      await enablePush(supabase)
      setAskPush(false)
      toast.success('Na-on na ang notification')
    } catch (error) {
      toast.error((error as Error).message)
    }
  }

  // Ask the server to notify the receiver; the message is already sent either way
  const notify = async (messageId: string) => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return
    fetch('/api/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ messageId }),
    }).catch(() => {})
  }

  // Fetch names for everyone I have a chat with
  const partnerOf = (m: Message) => (m.sender_id === me ? m.recipient_id : m.sender_id)
  const latest = new Map<string, Message>()
  messages.forEach((m) => latest.set(partnerOf(m), m))
  const chats = [...latest.entries()].sort((a, b) => b[1].created_at.localeCompare(a[1].created_at))
  const unknown = chats.map(([id]) => id).filter((id) => !people[id]).join(',')

  useEffect(() => {
    if (!unknown) return
    supabase.from('profiles').select('id, display_name, avatar_url').in('id', unknown.split(','))
      .then(({ data }) => { if (data) remember(data) })
  }, [unknown, supabase])

  useEffect(() => {
    const term = search.trim()
    if (!term || !me) { setResults([]); return }
    let stale = false
    const timer = setTimeout(async () => {
      const { data } = await supabase.from('profiles').select('id, display_name, avatar_url')
        .ilike('display_name', `%${term}%`).neq('id', me).limit(10)
      if (!stale) setResults(data || [])
    }, 300)
    return () => { stale = true; clearTimeout(timer) }
  }, [search, me, supabase])

  const thread = messages.filter((m) => partnerOf(m) === active)

  const threadIds = thread.map((m) => m.id).join(',')
  useEffect(() => {
    if (!threadIds) return
    const ids = threadIds.split(',').slice(-200)
    supabase.from('message_reactions').select('*').in('message_id', ids).then(({ data }) => {
      if (data) setReactions((old) => [...old.filter((r) => !ids.includes(r.message_id)), ...data])
    })
  }, [threadIds, supabase])

  const unreadFrom = (id: string) => messages.filter((m) => m.sender_id === id && m.recipient_id === me && m.read_at === null).length
  const activeUnread = active ? unreadFrom(active) : 0
  const lastMine = [...thread].reverse().find((m) => m.sender_id === me)

  // Mark the open chat as read, only while the tab is actually visible
  useEffect(() => {
    if (!activeUnread) return
    const markRead = async () => {
      if (document.visibilityState !== 'visible') return
      const { data } = await supabase.from('messages').update({ read_at: new Date().toISOString() })
        .eq('recipient_id', me).eq('sender_id', active).is('read_at', null).select()
      if (data) setMessages((old) => merge(old, data as Message[]))
    }
    markRead()
    document.addEventListener('visibilitychange', markRead)
    return () => document.removeEventListener('visibilitychange', markRead)
  }, [active, activeUnread, me, supabase])

  const lastId = thread[thread.length - 1]?.id
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'nearest' })
  }, [active, lastId])

  const loadOlder = async () => {
    const partner = active
    const oldest = thread[0]?.created_at
    if (!oldest || loadingOlder) return
    setLoadingOlder(true)
    const { data, error } = await supabase.from('messages').select('*')
      .or(`and(sender_id.eq.${me},recipient_id.eq.${partner}),and(sender_id.eq.${partner},recipient_id.eq.${me})`)
      .lt('created_at', oldest).order('created_at', { ascending: false }).limit(PAGE)
    setLoadingOlder(false)
    if (error) { toast.error('Dili ma-load ang daang messages'); return }
    if (data.length < PAGE) setNoOlder((old) => ({ ...old, [partner]: true }))
    const box = scrollRef.current
    const fromBottom = box ? box.scrollHeight - box.scrollTop : 0
    setMessages((old) => merge(old, data as Message[]))
    requestAnimationFrame(() => { if (box) box.scrollTop = box.scrollHeight - fromBottom })
  }

  const unsend = async (m: Message) => {
    setMenu('')
    if (!window.confirm('I-delete ni nga message? Mawala sa inyong duha.')) return
    const { data, error } = await supabase.from('messages').delete().eq('id', m.id).select()
    if (error || !data.length) { toast.error('Wala na-delete'); return }
    setMessages((old) => old.filter((x) => x.id !== m.id))
    if (editing === m.id) cancelEdit()
    if (m.image_path) await supabase.storage.from('chat-images').remove([m.image_path])
  }

  const startEdit = (m: Message) => {
    setMenu('')
    setEditing(m.id)
    setText(m.content)
  }

  const cancelEdit = () => {
    setEditing('')
    setText('')
  }

  const react = async (messageId: string, emoji: string) => {
    setMenu('')
    const same = reactions.some((r) => r.message_id === messageId && r.user_id === me && r.emoji === emoji)
    const res = same
      ? await supabase.from('message_reactions').delete().eq('message_id', messageId).eq('user_id', me)
      : await supabase.from('message_reactions').upsert({ message_id: messageId, user_id: me, emoji })
    if (res.error) { toast.error('Wala na-react'); return }
    setReactions((old) => {
      const rest = old.filter((r) => r.message_id !== messageId || r.user_id !== me)
      return same ? rest : [...rest, { message_id: messageId, user_id: me, emoji }]
    })
  }

  const isBlocked = blocked.includes(active)
  const toggleBlock = async () => {
    const id = active
    if (!isBlocked && !window.confirm('I-block ni nga user? Dili na mo makapadala ug message sa usag usa.')) return
    const { error } = isBlocked
      ? await supabase.from('blocks').delete().eq('blocker_id', me).eq('blocked_id', id)
      : await supabase.from('blocks').insert({ blocked_id: id })
    if (error) { toast.error('Wala na-save'); return }
    setBlocked((old) => (isBlocked ? old.filter((x) => x !== id) : [...old, id]))
  }

  const type = (value: string) => {
    setText(value)
    if (value && Date.now() - lastTypingSent.current > 2000) {
      lastTypingSent.current = Date.now()
      typingChannel.current?.send({ type: 'broadcast', event: 'typing', payload: { from: me } })
    }
  }

  const sendImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !active || uploading) return
    if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) { toast.error('JPG, PNG, GIF o WEBP lang'); return }
    if (file.size > 5 * 1024 * 1024) { toast.error('Dako ra kaayo. 5 MB ang limit'); return }
    setUploading(true)
    const to = active
    const path = `${me}/${to}/${crypto.randomUUID()}.${file.type.split('/')[1]}`
    const up = await supabase.storage.from('chat-images').upload(path, file)
    const res = up.error ? null : await supabase.from('messages').insert({ recipient_id: to, content: '', image_path: path }).select().single()
    setUploading(false)
    if (!res || res.error) { toast.error('Wala na-send ang picture'); return }
    setMessages((old) => merge(old, [res.data as Message]))
    notify(res.data.id)
  }

  const theme = THEMES.find((t) => t.id === themes[active]) || THEMES[0]

  const chooseTheme = (id: string) => {
    const next = { ...themes, [active]: id }
    setThemes(next)
    setPicking(false)
    try { localStorage.setItem('chat-themes', JSON.stringify(next)) } catch {}
  }

  const open = (person: Person) => {
    setPicking(false)
    setMenu('')
    setEditing('')
    remember([person])
    setActive(person.id)
    setSearch('')
    setText('')
  }

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault()
    const content = text.trim()
    if (!content || !active || sending) return
    setSending(true)
    const { data, error } = editing
      ? await supabase.rpc('edit_message', { message_id: editing, new_content: content })
      : await supabase.from('messages').insert({ recipient_id: active, content }).select().single()
    setSending(false)
    if (error) { toast.error('Wala na-send, sulayi usab'); return }
    setMessages((old) => merge(old, [data as Message]))
    if (!editing) notify((data as Message).id)
    setEditing('')
    setText('')
  }

  const row = (person: Person, preview?: string) => (
    <button key={person.id} onClick={() => open(person)}
      className={`w-full flex items-center gap-3 p-3 mb-1 rounded-2xl text-left border transition ${active === person.id ? 'bg-gradient-to-r from-blue-500/20 to-purple-500/20 border-blue-500/30' : 'border-transparent hover:bg-white/5'}`}>
      <span className="relative shrink-0">
        <Avatar person={person} />
        {online.includes(person.id) && !blocked.includes(person.id) && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#1a1a25] bg-green-500" />}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-white truncate">{nameOf(person)}</span>
        {preview && <span className={`block text-xs truncate ${unreadFrom(person.id) ? 'text-white font-semibold' : 'text-gray-500'}`}>{preview}</span>}
      </span>
      {unreadFrom(person.id) > 0 && (
        <span className="ml-auto shrink-0 min-w-5 h-5 px-1.5 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center">{unreadFrom(person.id)}</span>
      )}
    </button>
  )

  return (
    <div className="fixed inset-x-0 top-0 z-[60] flex h-dvh items-center justify-center bg-[#0f0f17] md:p-6"
      onMouseDown={(e) => { if (e.target === e.currentTarget) router.push('/dashboard') }}>
    <Backdrop color={theme.bubble} />
    <div className="relative h-full w-full md:h-[min(680px,calc(100%-6rem))] md:max-w-4xl">
    <Link href="/dashboard" aria-label="Balik sa Dashboard" className={`${active ? 'hidden md:flex' : 'flex'} absolute right-3 top-3 z-10 h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/10 text-gray-200 hover:bg-white/20 md:right-0 md:-top-12`}><X size={20} /></Link>
    <div className="flex h-full w-full md:border md:rounded-3xl md:shadow-2xl border-white/10 bg-gradient-to-br from-blue-600/10 via-transparent to-purple-600/15 overflow-hidden">
      <section className={`${active ? 'hidden md:flex' : 'flex'} w-full md:w-72 flex-col border-r border-white/10 bg-white/[0.03] backdrop-blur-xl`}>
        <div className="p-4 border-b border-white/10">
          <h1 className="text-2xl font-bold mb-3 bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">Messages</h1>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Pangita ug user..."
            className="w-full rounded-full bg-white/5 border border-white/10 px-4 py-2.5 text-base md:text-sm text-white outline-none focus:border-blue-500/60" />
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {askPush && (
            <button type="button" onClick={turnOnPush} className="mb-2 flex w-full items-center justify-center gap-2 rounded-2xl border border-blue-500/30 bg-blue-500/15 p-3 text-sm text-blue-200"><Bell size={16} /> I-on ang notification</button>
          )}
          {search.trim()
            ? results.map((p) => row(p))
            : chats.map(([id, m]) => row(people[id] || { id, display_name: null, avatar_url: null }, m.content || '📷 Picture'))}
          {!search.trim() && chats.length === 0 && (
            <p className="p-4 text-sm text-gray-500">Wala pay chat. Pangitaa ang ngalan sa imong amigo sa taas.</p>
          )}
        </div>
      </section>

      <section className={`${active ? 'flex' : 'hidden md:flex'} flex-1 min-w-0 flex-col`}>
        {!active ? (
          <div className="m-auto text-center px-6">
            <span className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-blue-500/20 to-purple-500/20 text-blue-300">
              <MessageCircle size={36} />
            </span>
            <p className="font-semibold text-white">Imong mga message</p>
            <p className="text-sm text-gray-500">Pagpili ug chat o pangitaa ang imong amigo.</p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 p-3 border-b border-white/10 bg-white/5 backdrop-blur-xl">
              <button onClick={() => setActive('')} aria-label="Balik" className="md:hidden p-2 text-gray-400"><ArrowLeft size={20} /></button>
              <Avatar person={people[active]} />
              <div className="min-w-0">
                <p className="text-lg font-semibold text-white truncate">{nameOf(people[active])}</p>
                <p className={`text-xs ${typing || online.includes(active) ? 'text-green-400' : 'text-gray-500'}`}>
                  {isBlocked ? 'Na-block' : typing ? 'nag-type...' : online.includes(active) ? 'Online' : 'Offline'}
                </p>
              </div>
              <button type="button" onClick={() => setPicking(!picking)} aria-label="Ilisi ang theme" aria-expanded={picking} className="ml-auto p-2 text-gray-400 hover:text-white"><Palette size={20} /></button>
              <button type="button" onClick={toggleBlock} aria-label={isBlocked ? 'Unblock' : 'Block'} title={isBlocked ? 'Unblock' : 'Block'} className={`p-2 ${isBlocked ? 'text-red-400' : 'text-gray-400 hover:text-red-400'}`}><Ban size={20} /></button>
            </div>
            {picking && (
              <div className="flex gap-3 overflow-x-auto p-3 border-b border-white/10">
                {THEMES.map((t) => (
                  <button key={t.id} type="button" onClick={() => chooseTheme(t.id)} aria-pressed={theme.id === t.id} className="shrink-0 flex flex-col items-center gap-1 text-[11px] text-gray-400">
                    <span className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${theme.id === t.id ? 'border-white' : 'border-transparent'}`} style={{ background: t.bubble }}>{t.icon}</span>
                    {t.name}
                  </button>
                ))}
              </div>
            )}
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 md:px-6 py-4 flex flex-col" style={{ background: theme.bg }}
              onScroll={(e) => { if (e.currentTarget.scrollTop < 40 && thread.length >= PAGE && !noOlder[active]) loadOlder() }}>
              <div className="mt-auto" />
              {thread.length >= PAGE && !noOlder[active] && (
                <button type="button" onClick={loadOlder} className="mx-auto mb-2 shrink-0 rounded-full bg-white/10 px-4 py-1.5 text-xs text-gray-200">{loadingOlder ? 'Nag-load...' : 'Mo-load ug daan'}</button>
              )}
              {thread.length === 0 && <p className="text-center text-sm text-gray-400 pb-4">Ingna ug “Hi” 👋</p>}
              {thread.map((m, i) => {
                const mine = m.sender_id === me
                const newDay = i === 0 || dayLabel(thread[i - 1].created_at) !== dayLabel(m.created_at)
                const next = thread[i + 1]
                // last bubble in a run from the same person gets the avatar and time
                const last = !next || next.sender_id !== m.sender_id || dayLabel(next.created_at) !== dayLabel(m.created_at)
                  || Date.parse(next.created_at) - Date.parse(m.created_at) > 5 * 60000
                return (
                  <div key={m.id}>
                    {newDay && (
                      <p className="my-3 mx-auto w-fit rounded-full bg-black/30 px-3 py-1 text-[11px] text-gray-300">{dayLabel(m.created_at)}</p>
                    )}
                    <div className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'} ${last ? 'mb-3' : 'mb-0.5'}`}>
                      {!mine && <span className="w-10 shrink-0">{last && <Avatar person={people[active]} />}</span>}
                      <div className={`flex max-w-[75%] flex-col ${mine ? 'items-end' : 'items-start'}`}>
                        {menu === m.id && (
                          <div className="mb-1 flex items-center gap-1 rounded-full border border-white/10 bg-[#1a1a25] px-2 py-1 shadow-xl">
                            {!isBlocked && EMOJIS.map((emoji) => (
                              <button key={emoji} type="button" onClick={() => react(m.id, emoji)} className="h-8 w-8 rounded-full text-lg hover:bg-white/10">{emoji}</button>
                            ))}
                            {mine && !isBlocked && m.content && <button type="button" onClick={() => startEdit(m)} className="px-2 text-xs font-semibold text-blue-400">Edit</button>}
                            {mine && <button type="button" onClick={() => unsend(m)} className="px-2 text-xs font-semibold text-red-400">Delete</button>}
                          </div>
                        )}
                        <div className={`flex max-w-full items-center gap-1 ${mine ? 'flex-row-reverse' : ''}`}>
                        <div className={`flex min-w-0 flex-col ${mine ? 'items-end' : 'items-start'}`}>
                        {m.image_path && (
                          <ChatImage path={m.image_path} onLoad={() => bottomRef.current?.scrollIntoView({ block: 'nearest' })} />
                        )}
                        {m.content && (
                        <p className={`rounded-3xl px-4 py-2.5 text-[15px] whitespace-pre-wrap break-words shadow-md ${mine ? 'text-white' : 'text-gray-100 border border-white/10 backdrop-blur'} ${last ? (mine ? 'rounded-br-md' : 'rounded-bl-md') : ''}`}
                          style={{ background: mine ? theme.bubble : theme.other }}>{m.content}
                            {m.content.match(/\/games\/chess\/online\/[A-Z0-9]{5}\b/) && (
                              <Link href={m.content.match(/\/games\/chess\/online\/[A-Z0-9]{5}\b/)![0]} className="mt-2 block rounded-xl bg-white/20 px-4 py-2 text-center font-semibold">
                                ♟ {mine ? 'Open game' : 'Join game'}
                              </Link>
                            )}
                          </p>
                        )}
                        </div>
                        {(mine || !isBlocked) && (
                          <button type="button" onClick={() => setMenu(menu === m.id ? '' : m.id)} aria-label="Mga aksyon sa message" aria-expanded={menu === m.id} className="shrink-0 p-1 text-gray-500 hover:text-white"><MoreHorizontal size={16} /></button>
                        )}
                        </div>
                        {reactions.some((r) => r.message_id === m.id) && (
                          <p className="-mt-1 rounded-full border border-white/10 bg-[#1a1a25] px-2 text-sm">{reactions.filter((r) => r.message_id === m.id).map((r) => r.emoji).join('')}</p>
                        )}
                        {last && (
                          <p className="mt-1 px-1 text-[11px] text-gray-400">
                            {new Date(m.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                            {m.edited_at ? ', gi-edit' : ''}
                            {m.id === lastMine?.id && m.read_at ? ', Seen' : ''}
                          </p>
                        )}
                        {!last && m.edited_at && <p className="text-[11px] text-gray-400">gi-edit</p>}
                        {!last && m.id === lastMine?.id && m.read_at && <p className="text-[11px] text-gray-400">Seen</p>}
                      </div>
                    </div>
                  </div>
                )
              })}
              <div ref={bottomRef} />
            </div>
            {isBlocked ? (
              <div className="flex items-center justify-center gap-3 p-4 border-t border-white/10 bg-white/5 text-sm text-gray-300">
                Na-block nimo ni nga user.
                <button type="button" onClick={toggleBlock} className="font-semibold text-blue-400">Unblock</button>
              </div>
            ) : (
            <>
            {editing && (
              <div className="flex items-center justify-between gap-3 px-4 py-2 border-t border-white/10 bg-blue-500/10 text-xs text-blue-200">
                Gi-edit ang message
                <button type="button" onClick={cancelEdit} aria-label="Kanselahon ang edit" className="p-1"><X size={16} /></button>
              </div>
            )}
            <form onSubmit={send} className="flex gap-2 p-3 border-t border-white/10 bg-white/5 backdrop-blur-xl">
              <label className={`self-end flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/5 text-gray-300 hover:bg-white/10 ${uploading ? 'animate-pulse pointer-events-none' : ''}`}>
                <ImagePlus size={20} />
                <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={sendImage} disabled={uploading} aria-label="Send picture" className="sr-only" />
              </label>
              <textarea value={text} onChange={(e) => type(e.target.value)} maxLength={2000} rows={1} placeholder="Pagsulat ug message..."
                onKeyDown={(e) => {
                  // Enter sends on computers; phones keep Enter as a new line
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia('(pointer: fine)').matches) {
                    e.preventDefault()
                    send()
                  }
                }}
                className="field-sizing-content max-h-32 resize-none flex-1 min-w-0 rounded-3xl bg-white/5 border border-white/10 px-4 py-2.5 text-base md:text-sm text-white outline-none focus:border-blue-500/60" />
              <button type="submit" disabled={sending || !text.trim()} aria-label="Send" style={{ background: theme.bubble }} className="self-end flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white transition active:scale-95 disabled:opacity-40"><Send size={18} /></button>
            </form>
            </>
            )}
          </>
        )}
      </section>
    </div>
    </div>
    </div>
  )
}