'use client'

import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import Link from 'next/link'

export default function Home() {
  const [session, setSession] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
  }, [])

  if (loading) return <div className="p-8">Loading...</div>

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 gap-4">
      <h1 className="text-5xl font-bold">Life OS</h1>
      <p className="text-gray-500">Your personal all-in-one dashboard</p>
      {session ? (
        <Link href="/dashboard" className="bg-black text-white px-6 py-2 rounded">
          Go to Dashboard
        </Link>
      ) : (
        <div className="flex gap-4">
          <Link href="/login" className="bg-black text-white px-6 py-2 rounded">
            Login
          </Link>
          <Link href="/signup" className="border px-6 py-2 rounded">
            Sign Up
          </Link>
        </div>
      )}
    </main>
  )
}