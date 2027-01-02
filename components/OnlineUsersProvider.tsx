'use client'

import { createClient } from '@/lib/supabase'
import { createContext, useContext, useEffect, useState } from 'react'

const OnlineUsers = createContext<string[]>([])
export const useOnlineUsers = () => useContext(OnlineUsers)

export default function OnlineUsersProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = useState<string[]>([])

  useEffect(() => {
    const supabase = createClient()
    let cancelled = false
    let room: ReturnType<typeof supabase.channel> | null = null

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user || cancelled) return
      room = supabase.channel('online-users', { config: { presence: { key: user.id } } })
      room
        .on('presence', { event: 'sync' }, () => setIds(Object.keys(room!.presenceState())))
        .subscribe(async (state) => {
          if (state === 'SUBSCRIBED') await room!.track({ at: Date.now() })
        })
    })

    return () => {
      cancelled = true
      if (room) supabase.removeChannel(room)
    }
  }, [])

  return <OnlineUsers.Provider value={ids}>{children}</OnlineUsers.Provider>
}
