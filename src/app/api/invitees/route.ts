import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Create a new invitee (guest self-registering on invite page)
export async function POST(req: NextRequest) {
  const supabase = createServiceClient()

  try {
    const { event_id, name, contact } = await req.json()

    if (!event_id || !name) {
      return NextResponse.json({ error: 'Missing event_id or name' }, { status: 400 })
    }

    // Check if any open seats exist
    const { data: tables } = await supabase.from('tables').select('id').eq('event_id', event_id)
    const tableIds = tables?.map((t) => t.id) || []

    const { count: openSeats } = await supabase
      .from('seats')
      .select('id', { count: 'exact' })
      .eq('status', 'open')
      .in('table_id', tableIds)

    const rsvpStatus = (openSeats || 0) > 0 ? 'pending' : 'waitlisted'

    const { data: invitee, error } = await supabase
      .from('invitees')
      .insert({ event_id, name, contact: contact || null, rsvp_status: rsvpStatus })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ invitee, hasOpenSeats: (openSeats || 0) > 0 })
  } catch (err) {
    console.error('Invitee error:', err)
    return NextResponse.json({ error: 'Failed to create invitee' }, { status: 500 })
  }
}
