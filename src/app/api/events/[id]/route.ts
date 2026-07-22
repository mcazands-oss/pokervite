import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const supabase = createServiceClient()
  const { id } = await params

  try {
    // Try by UUID first, then by slug
    let query = supabase
      .from('events')
      .select(`
        *,
        game_structure(*),
        tables(*, seats(*)),
        invitees(*)
      `)

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    const { data: event, error } = uuidRegex.test(id)
      ? await query.eq('id', id).single()
      : await query.eq('invite_slug', id).single()

    if (error || !event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }

    return NextResponse.json({ event })
  } catch (err) {
    console.error('Get event error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
