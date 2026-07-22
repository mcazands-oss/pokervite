import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { generateSlug } from '@/lib/utils'
import crypto from 'crypto'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const supabase = createServiceClient()

  try {
    const body = await req.json()
    const {
      title,
      gameType,
      format,
      startsAt,
      lateRegClosesAt,
      location,
      hostNote,
      tables,
      structure,
    } = body

    if (!title || !startsAt || !tables?.length) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Generate a host token (for host-only actions)
    const hostId = crypto.randomUUID()
    const slug = generateSlug(title)

    // Create event
    const { data: event, error: eventError } = await supabase
      .from('events')
      .insert({
        host_id: hostId,
        title,
        game_type: gameType || "Texas Hold'em",
        format: format || 'tournament',
        starts_at: startsAt,
        late_reg_closes_at: lateRegClosesAt || null,
        location: location || null,
        host_note: hostNote || null,
        invite_slug: slug,
      })
      .select()
      .single()

    if (eventError) throw eventError

    // Create game structure
    const { error: structureError } = await supabase.from('game_structure').insert({
      event_id: event.id,
      ...structure,
    })
    if (structureError) throw structureError

    // Create tables + seats
    for (let i = 0; i < tables.length; i++) {
      const t = tables[i]
      const { data: tableRow, error: tableError } = await supabase
        .from('tables')
        .insert({
          event_id: event.id,
          table_number: i + 1,
          label: t.label || `Table ${i + 1}`,
          seat_count: t.seat_count || 8,
        })
        .select()
        .single()

      if (tableError) throw tableError

      // Create seats for this table
      const seatInserts = Array.from({ length: tableRow.seat_count }, (_, idx) => ({
        table_id: tableRow.id,
        seat_number: idx + 1,
        status: 'open' as const,
      }))

      const { error: seatsError } = await supabase.from('seats').insert(seatInserts)
      if (seatsError) throw seatsError
    }

    return NextResponse.json({
      event: { ...event, host_id: hostId },
      hostToken: hostId,
    })
  } catch (err: unknown) {
    console.error('Error creating event:', err)
    return NextResponse.json({ error: 'Failed to create event' }, { status: 500 })
  }
}
