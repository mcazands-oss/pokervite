export const dynamic = 'force-dynamic'

import { notFound } from 'next/navigation'
import { createServiceClient } from '@/lib/supabase'
import HostDashboard from './HostDashboard'

interface Props {
  params: Promise<{ id: string }>
  searchParams: Promise<{ host?: string }>
}

async function getEvent(id: string) {
  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('events')
    .select('*, game_structure(*), tables(*, seats(*)), invitees(*)')
    .eq('id', id)
    .single()

  if (error || !data) return null
  return data
}

export default async function EventPage({ params, searchParams }: Props) {
  const { id } = await params
  const { host } = await searchParams

  const event = await getEvent(id)
  if (!event) notFound()

  const isHost = host === '1' // Simple flag — in production use a signed token

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://pokervite.com'
  const inviteUrl = `${appUrl}/invite/${event.invite_slug}`

  return <HostDashboard event={event as never} inviteUrl={inviteUrl} isHost={isHost} />
}
