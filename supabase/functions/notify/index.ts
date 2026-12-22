// Call from a scheduled server job with JWT verification enabled.
import { createClient } from 'npm:@supabase/supabase-js@2'
Deno.serve(async (req) => {
  const secret = Deno.env.get('NIDO_CRON_SECRET')
  if (req.method !== 'POST' || !secret || req.headers.get('x-nido-cron') !== secret)
    return new Response(null, { status: 403 })
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data, error } = await admin.rpc('take_notices')
  if (error) return new Response(null, { status: 500 })
  const auth = Deno.env.get('EXPO_ACCESS_TOKEN')
  for (let start = 0; start < data.length; start += 100) {
    const batch = data.slice(start, start + 100).map(({ token }: { token: string }) => ({
      to: token,
      title: 'Nido',
      body: 'Tienes novedades en Nido.',
      channelId: 'default',
    }))
    const result = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(auth ? { Authorization: 'Bearer ' + auth } : {}),
      },
      body: JSON.stringify(batch),
    })
    if (!result.ok) return new Response(null, { status: 502 })
  }
  return new Response(null, { status: 204 })
})
