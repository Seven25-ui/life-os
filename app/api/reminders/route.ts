import { createClient } from '@supabase/supabase-js'
import webpush from 'web-push'

// Gitawag ni Vercel Cron kausa kada adlaw (tan-awa ang vercel.json)
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 })
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  if (!url || !service || !publicKey || !privateKey) return new Response('Push is not set up', { status: 500 })

  const db = createClient(url, service, { auth: { persistSession: false } })
  webpush.setVapidDetails('https://life-os-dun-omega.vercel.app', publicKey, privateKey)

  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })
  const { data: subs, error } = await db.from('push_subscriptions').select('*')
  if (error) {
    console.error('reminders db', error.message)
    return new Response('Database error', { status: 500 })
  }

  let sent = 0
  for (const userId of new Set((subs || []).map((s) => s.user_id))) {
    const [tasks, habits] = await Promise.all([
      db.from('tasks').select('id', { count: 'exact', head: true })
        .eq('user_id', userId).eq('completed', false).lte('due_date', today),
      db.from('habits').select('last_completed').eq('user_id', userId),
    ])
    if (tasks.error || habits.error) console.error('reminders query', tasks.error?.message, habits.error?.message)
    const due = tasks.count || 0
    const left = (habits.data || []).filter((h) => h.last_completed !== today).length
    console.log('reminders user', { due, left })
    if (!due && !left) continue

    const parts = []
    if (due) parts.push(`${due} ka task nga due`)
    if (left) parts.push(`${left} ka habit nga wala pa nahuman`)
    const payload = JSON.stringify({
      title: 'Pahinumdom gikan sa Life OS',
      body: `Naa kay ${parts.join(' ug ')}.`,
      url: due ? '/tasks' : '/habits',
    })

    for (const s of (subs || []).filter((x) => x.user_id === userId)) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 14400 })
        sent++
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode
        if (code === 404 || code === 410) await db.from('push_subscriptions').delete().eq('endpoint', s.endpoint)
        else console.error('reminder failed', code)
      }
    }
  }
  console.log('reminders', { today, subs: subs?.length, sent })
  return Response.json({ sent })
}