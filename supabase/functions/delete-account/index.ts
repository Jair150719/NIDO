import { createClient } from 'npm:@supabase/supabase-js@2'
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
}
const result = (status: number) => new Response(null, { status, headers })
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return result(204)
  if (req.method !== 'POST') return result(405)
  const jwt = req.headers.get('authorization')?.replace(/^Bearer /i, '')
  if (!jwt) return result(401)
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  })
  const {
    data: { user },
    error,
  } = await admin.auth.getUser(jwt)
  if (error || !user) return result(401)
  const body = await req.json().catch(() => ({}))
  if (body.confirm !== 'ELIMINAR') return result(400)
  const { data: membership, error: readError } = await admin
    .from('couple_members')
    .select('person')
    .eq('person', user.id)
    .maybeSingle()
  if (readError || membership) return result(409)
  // Auth refuses deletion while objects are owned. Remove only this caller's uploads.
  for (;;) {
    const { data: objects, error: listError } = await admin.rpc('owned_paths', { subject: user.id })
    if (listError) return result(500)
    if (!objects.length) break
    const deletion = await admin.storage
      .from('private')
      .remove(objects.map((x: { path: string }) => x.path))
    if (deletion.error || !deletion.data?.length) return result(500)
  }
  const deletion = await admin.auth.admin.deleteUser(user.id)
  return result(deletion.error ? 409 : 204)
})
