import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const supabase = createServiceClient()

  try {
    const { event_id, type, amount, player_id, player_name } = await req.json()

    if (!event_id || !type || amount == null) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('buyin_log')
      .insert({ event_id, type, amount, player_id: player_id || null, player_name: player_name || null })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ entry: data })
  } catch (err) {
    console.error('Buyin log error:', err)
    return NextResponse.json({ error: 'Failed to log entry' }, { status: 500 })
  }
}
