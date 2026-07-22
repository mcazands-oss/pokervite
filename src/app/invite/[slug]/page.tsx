export const dynamic = 'force-dynamic'

import { notFound } from 'next/navigation'
import { createServiceClient } from '@/lib/supabase'
import InvitePage from './InvitePage'

interface Props {
  params: Promise<{ slug: string }>
}

async function getEventBySlug(slug: string) {
  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('events')
    .select('*, game_structure(*), tables(*, seats(*)), invitees(*)')
    .eq('invite_slug', slug)
    .single()

  if (error || !data) return null
  return data
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const event = await getEventBySlug(slug)
  if (!event) return { title: 'Game Not Found — PokerVite' }

  return {
    title: `${event.title} — PokerVite`,
    description: `You're invited to ${event.title}. Claim your seat now!`,
  }
}

export default async function InvitePageWrapper({ params }: Props) {
  const { slug } = await params
  const event = await getEventBySlug(slug)

  if (!event) notFound()

  return <InvitePage event={event as never} />
}
