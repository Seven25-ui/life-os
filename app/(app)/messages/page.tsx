'use client'

import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { ArrowLeft, MessageCircle, Send } from 'lucide-react'

type Message = { id: string; sender_id: string; recipient_id: string; content: string; created_at: string }
type Person = { id: string; display_name: string | null; avatar_url: string | null }

const nameOf = (p?: Person) => p?.display_name || 'Walay ngalan'

function merge(old: Message[], incoming: Message[]) {
  const map = new Map(old.map((m) => [m.id, m]))
  incoming.forEach((m) => map.set(m.id, m))
  return [...map.values()].sort((a, b) => a.created_at.localeCompare(b.created_at))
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
      .subscribe((status) => { if (status === 'SUBSCRIBED') load() })
    return () => { supabase.removeChannel(channel) }
  }, [me, supabase, load])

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

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'nearest' })
  }, [active, thread.length])

  const open = (person: Person) => {
    remember([person])
    setActive(person.id)
    setSearch('')
    setText('')
  }

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    const content = text.trim()
    if (!content || !active || sending) return
    setSending(true)
    const { data, error } = await supabase
      .from('messages').insert({ recipient_id: active, content }).select().single()
    setSending(false)
    if (error) { toast.error('Wala na-send, sulayi usab'); return }
    setMessages((old) => merge(old, [data as Message]))
    setText('')
  }

  const row = (person: Person, preview?: string) => (
    <button key={person.id} onClick={() => open(person)}
      className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition ${active === person.id ? 'bg-blue-500/15' : 'hover:bg-white/5'}`}>
      <Avatar person={person} />
      <span className="min-w-0">
        <span className="block text-sm font-medium text-white truncate">{nameOf(person)}</span>
        {preview && <span className="block text-xs text-gray-500 truncate">{preview}</span>}
      </span>
    </button>
  )

  return (
    <div className="max-w-5xl mx-auto flex h-[calc(100dvh-7rem)] md:h-[calc(100dvh-10rem)] rounded-2xl border border-gray-800 bg-[#1a1a25] overflow-hidden">
      <section className={`${active ? 'hidden md:flex' : 'flex'} w-full md:w-72 flex-col border-r border-gray-800`}>
        <div className="p-3 border-b border-gray-800">
          <h1 className="text-lg font-bold text-white mb-2">Messages</h1>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Pangita ug user..."
            className="w-full rounded-xl bg-[#0f0f17] border border-gray-800 px-3 py-2 text-base md:text-sm text-white outline-none focus:border-blue-500/60" />
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {search.trim()
            ? results.map((p) => row(p))
            : chats.map(([id, m]) => row(people[id] || { id, display_name: null, avatar_url: null }, m.content))}
          {!search.trim() && chats.length === 0 && (
            <p className="p-4 text-sm text-gray-500">Wala pay chat. Pangitaa ang ngalan sa imong amigo sa taas.</p>
          )}
        </div>
      </section>

      <section className={`${active ? 'flex' : 'hidden md:flex'} flex-1 min-w-0 flex-col`}>
        {!active ? (
          <div className="m-auto text-center text-gray-500">
            <MessageCircle size={40} className="mx-auto mb-2" />
            <p className="text-sm">Pagpili ug chat</p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 p-3 border-b border-gray-800">
              <button onClick={() => setActive('')} aria-label="Balik" className="md:hidden p-2 text-gray-400"><ArrowLeft size={20} /></button>
              <Avatar person={people[active]} />
              <p className="font-semibold text-white truncate">{nameOf(people[active])}</p>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {thread.map((m) => (
                <div key={m.id} className={`flex ${m.sender_id === me ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-2xl px-3 py-2 ${m.sender_id === me ? 'bg-blue-600 text-white' : 'bg-[#0f0f17] text-gray-200'}`}>
                    <p className="text-sm whitespace-pre-wrap break-words">{m.content}</p>
                    <p className="text-[10px] opacity-60 text-right">{new Date(m.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</p>
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
            <form onSubmit={send} className="flex gap-2 p-3 border-t border-gray-800">
              <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Pagsulat ug message..."
                className="flex-1 min-w-0 rounded-xl bg-[#0f0f17] border border-gray-800 px-3 py-2 text-base md:text-sm text-white outline-none focus:border-blue-500/60" />
              <button type="submit" disabled={sending || !text.trim()} aria-label="Send" className="rounded-xl bg-blue-600 px-4 text-white disabled:opacity-40"><Send size={18} /></button>
            </form>
          </>
        )}
      </section>
    </div>
  )
}