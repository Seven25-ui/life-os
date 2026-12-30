import { createClient } from '@supabase/supabase-js'
import webpush from 'web-push'

const ALLOWED = /^https:\/\/(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com|web\.push\.apple\.com)\//

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  if (!url || !service || !publicKey || !privateKey) return new Response('Push is not set up', { status: 500 })

  const token = request.headers.get('authorization')?.replace('Bearer ', '')
  const { messageId } = await request.json().catch(() => ({}))
  if (!token || typeof messageId !== 'string') return new Response('Bad request', { status: 400 })

  // server only: this client skips Row Level Security
  const db = createClient(url, service, { auth: { persistSession: false } })
  const { data: { user } } = await db.auth.getUser(token)
  if (!user) return new Response('Unauthorized', { status: 401 })

  // only the sender, only for a fresh message, and only once
  const { data: message } = await db.from('messages')
    .update({ pushed_at: new Date().toISOString() })
    .eq('id', messageId).eq('sender_id', user.id).is('pushed_at', null)
    .gt('created_at', new Date(Date.now() - 60_000).toISOString())
    .select('recipient_id, content').maybeSingle()
  if (!message) return new Response(null, { status: 204 })

  const [{ data: profile }, { data: subs }] = await Promise.all([
    db.from('profiles').select('display_name').eq('id', user.id).maybeSingle(),
    db.from('push_subscriptions').select('*').eq('user_id', message.recipient_id),
  ])

  webpush.setVapidDetails('https://life-os-dun-omega.vercel.app', publicKey, privateKey)
  const payload = JSON.stringify({
    title: profile?.display_name || 'Bag-ong message',
    body: message.content ? message.content.slice(0, 120) : '📷 Picture',
  })

  await Promise.all((subs || []).filter((s) => ALLOWED.test(s.endpoint)).map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 86400 })
    } catch (error) {
      const code = (error as { statusCode?: number }).statusCode
      if (code === 404 || code === 410) await db.from('push_subscriptions').delete().eq('endpoint', s.endpoint)
      else console.error('push failed', code)
    }
  }))
  return new Response(null, { status: 204 })
}
