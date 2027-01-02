import { createClient } from '@supabase/supabase-js'
import webpush from 'web-push'

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  if (!url || !service || !publicKey || !privateKey) return new Response('Push is not set up', { status: 500 })

  const token = request.headers.get('authorization')?.replace('Bearer ', '')
  const { code } = await request.json().catch(() => ({}))
  if (!token || typeof code !== 'string') return new Response('Bad request', { status: 400 })

  const db = createClient(url, service, { auth: { persistSession: false } })
  const { data: { user } } = await db.auth.getUser(token)
  if (!user) return new Response('Unauthorized', { status: 401 })

  const { data: game } = await db.from('chess_games').select('*').eq('code', code).maybeSingle()
  if (!game || game.status !== 'playing') return new Response(null, { status: 204 })
  const next = game.fen.split(' ')[1] === 'w' ? game.white_player_id : game.black_player_id
  const mover = next === game.white_player_id ? game.black_player_id : game.white_player_id
  if (user.id !== mover || game.pushed_fen === game.fen) return new Response(null, { status: 204 })
  await db.from('chess_games').update({ pushed_fen: game.fen }).eq('code', code)

  const { data: subs } = await db.from('push_subscriptions').select('*').eq('user_id', next)
  webpush.setVapidDetails('https://life-os-dun-omega.vercel.app', publicKey, privateKey)
  const payload = JSON.stringify({ title: 'Chess', body: 'Imong turn na!', url: `/games/chess/online/${code}` })
  await Promise.all((subs || []).map((s) =>
    webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 3600 }).catch(() => {})
  ))
  return new Response(null, { status: 204 })
}
