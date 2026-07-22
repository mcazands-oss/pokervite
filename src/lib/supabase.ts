import { createClient, SupabaseClient } from '@supabase/supabase-js'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyClient = SupabaseClient<any>

// Browser singleton
let _client: AnyClient | null = null

export function getSupabaseClient(): AnyClient {
  if (!_client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    _client = createClient(url, key, {
      realtime: { params: { eventsPerSecond: 10 } },
    })
  }
  return _client
}

// Named export used in client components — lazy getter
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const supabase: AnyClient = new Proxy({} as AnyClient, {
  get(_target, prop) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (getSupabaseClient() as any)[prop]
  },
})

// Server-side client created on demand in API routes
export function createServiceClient(): AnyClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!
  return createClient(url, key, { auth: { persistSession: false } })
}
