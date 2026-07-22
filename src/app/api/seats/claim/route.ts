import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const supabase = createServiceClient()

  try {
    const { seat_id, invitee_id, invitee_name } = await req.json()

    if (!seat_id || !invitee_id) {
      return NextResponse.json({ success: false, error: 'Missing seat_id or invitee_id' }, { status: 400 })
    }

    // Use the atomic RPC function to claim the seat with row-level locking
    const { data, error } = await supabase.rpc('claim_seat', {
      p_seat_id: seat_id,
      p_invitee_id: invitee_id,
      p_invitee_name: invitee_name || 'Guest',
    })

    if (error) throw error

    const result = data as { success: boolean; error?: string }

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 409 })
    }

    // Check if all seats are now full → notify waitlist top person
    // Get event via seat → table → event
    const { data: seat } = await supabase
      .from('seats')
      .select('table_id, tables(event_id)')
      .eq('id', seat_id)
      .single()

    if (seat) {
      const tableData = seat.tables as unknown as { event_id: string } | null
      if (tableData?.event_id) {
        const eventId = tableData.event_id

        // Count open seats across all tables for this event
        const { count: openCount } = await supabase
          .from('seats')
          .select('id', { count: 'exact' })
          .eq('status', 'open')
          .in(
            'table_id',
            (await supabase.from('tables').select('id').eq('event_id', eventId)).data?.map((t) => t.id) || []
          )

        // If no open seats, mark all waitlisted invitees as such (status already set)
        // Notification would happen here in production
        console.log(`Event ${eventId}: ${openCount} open seats remaining`)
      }
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Seat claim error:', err)
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 })
  }
}
