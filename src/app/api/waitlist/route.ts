import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const supabase = createServiceClient()

  try {
    const { event_id, name, contact } = await req.json()

    if (!event_id || !name) {
      return NextResponse.json({ error: 'Missing event_id or name' }, { status: 400 })
    }

    // Create invitee record with waitlisted status
    const { data: invitee, error: inviteeError } = await supabase
      .from('invitees')
      .insert({ event_id, name, contact: contact || null, rsvp_status: 'waitlisted' })
      .select()
      .single()

    if (inviteeError) throw inviteeError

    // Get current waitlist length for position
    const { count } = await supabase
      .from('waitlist')
      .select('id', { count: 'exact' })
      .eq('event_id', event_id)

    const position = (count || 0) + 1

    // Add to waitlist
    const { data: waitlistEntry, error: waitlistError } = await supabase
      .from('waitlist')
      .insert({ event_id, invitee_id: invitee.id, position })
      .select()
      .single()

    if (waitlistError) throw waitlistError

    return NextResponse.json({ invitee, waitlistEntry, position })
  } catch (err) {
    console.error('Waitlist error:', err)
    return NextResponse.json({ error: 'Failed to join waitlist' }, { status: 500 })
  }
}
