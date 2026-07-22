'use client'
import { useState } from 'react'
import { Copy, Check, ExternalLink } from 'lucide-react'
import Button from '@/components/ui/Button'
import SeatTable from '@/components/poker/SeatTable'
import PotCalculator from '@/components/poker/PotCalculator'
import { formatDate, formatTime, formatCurrency } from '@/lib/utils'
import type { EventWithDetails, Invitee } from '@/types/database'
import Link from 'next/link'

interface Props {
  event: EventWithDetails
  inviteUrl: string
  isHost: boolean
}

export default function HostDashboard({ event, inviteUrl, isHost }: Props) {
  const [copied, setCopied] = useState(false)

  const structure = event.game_structure
  const tables = event.tables || []
  const invitees = event.invitees || []

  const totalSeats = tables.reduce((s, t) => s + t.seat_count, 0)
  const claimedSeats = tables.reduce(
    (s, t) => s + t.seats.filter((seat) => seat.status === 'claimed').length,
    0
  )

  async function copyInviteLink() {
    await navigator.clipboard.writeText(inviteUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <main className="min-h-screen">
      {/* Nav */}
      <nav className="border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-xl">🃏</span>
          <span className="font-bold text-white">PokerVite</span>
        </Link>
        {isHost && (
          <span className="text-xs bg-green-500/20 text-green-400 border border-green-500/30 rounded-full px-3 py-1">
            Host View
          </span>
        )}
      </nav>

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        {/* Event header */}
        <div>
          <h1 className="text-3xl font-bold text-white">{event.title}</h1>
          <div className="flex flex-wrap items-center gap-3 mt-2 text-zinc-400 text-sm">
            <span>{formatDate(event.starts_at)}</span>
            <span>·</span>
            <span>{formatTime(event.starts_at)}</span>
            {event.location && (
              <>
                <span>·</span>
                <span>{event.location}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs bg-zinc-800 text-zinc-400 border border-zinc-700 rounded-full px-3 py-1">
              {event.game_type}
            </span>
            <span
              className={`text-xs rounded-full px-3 py-1 border ${
                event.format === 'tournament'
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                  : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
              }`}
            >
              {event.format === 'tournament' ? '🏆 Tournament' : '💵 Cash Game'}
            </span>
          </div>
        </div>

        {/* Invite link (host only) */}
        {isHost && (
          <div className="bg-zinc-900 rounded-2xl border border-zinc-700 p-4 space-y-3">
            <p className="text-sm font-medium text-zinc-300">Share this link with your players:</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-sm bg-zinc-800 rounded-lg px-3 py-2 text-green-400 truncate">
                {inviteUrl}
              </code>
              <Button size="sm" variant="secondary" onClick={copyInviteLink}>
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? 'Copied!' : 'Copy'}
              </Button>
              <a href={inviteUrl} target="_blank" rel="noreferrer">
                <Button size="sm" variant="ghost">
                  <ExternalLink size={16} />
                </Button>
              </a>
            </div>
          </div>
        )}

        {/* Seat summary */}
        <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-3xl font-bold text-white">
                {claimedSeats} <span className="text-zinc-500 text-xl font-normal">/ {totalSeats}</span>
              </div>
              <div className="text-zinc-400 text-sm mt-0.5">seats filled</div>
            </div>
            <div className="w-24 h-24 relative">
              <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="#27272a" strokeWidth="3" />
                <circle
                  cx="18"
                  cy="18"
                  r="15.9"
                  fill="none"
                  stroke="#22c55e"
                  strokeWidth="3"
                  strokeDasharray={`${totalSeats > 0 ? (claimedSeats / totalSeats) * 100 : 0} 100`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white">
                {totalSeats > 0 ? Math.round((claimedSeats / totalSeats) * 100) : 0}%
              </div>
            </div>
          </div>
        </div>

        {/* Game structure summary */}
        {structure && (
          <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-4">
            <h3 className="font-semibold text-white mb-3">Game Structure</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {event.format === 'tournament' && (
                <>
                  {structure.buy_in_amount != null && (
                    <Stat label="Buy-In" value={formatCurrency(structure.buy_in_amount)} />
                  )}
                  {structure.starting_chips != null && (
                    <Stat label="Starting Chips" value={structure.starting_chips.toLocaleString()} />
                  )}
                  {structure.blind_raise_minutes != null && (
                    <Stat label="Blind Levels" value={`${structure.blind_raise_minutes} min`} />
                  )}
                  {structure.rebuys_allowed && structure.rebuy_cost != null && (
                    <Stat label="Rebuy" value={formatCurrency(structure.rebuy_cost)} />
                  )}
                  {structure.addons_allowed && structure.addon_cost != null && (
                    <Stat label="Add-On" value={formatCurrency(structure.addon_cost)} />
                  )}
                  {structure.payout_places != null && (
                    <Stat label="Paid Places" value={`Top ${structure.payout_places}`} />
                  )}
                </>
              )}
              {event.format === 'cash' && (
                <>
                  {structure.blind_level && <Stat label="Blinds" value={structure.blind_level} />}
                  {structure.min_buy_in != null && (
                    <Stat label="Min Buy-In" value={formatCurrency(structure.min_buy_in)} />
                  )}
                  {structure.max_buy_in != null && (
                    <Stat label="Max Buy-In" value={formatCurrency(structure.max_buy_in)} />
                  )}
                </>
              )}
            </div>
            {event.host_note && (
              <div className="mt-3 pt-3 border-t border-zinc-800">
                <p className="text-xs text-zinc-500 font-medium uppercase tracking-wide mb-1">Host Note</p>
                <p className="text-sm text-zinc-300 whitespace-pre-line">{event.host_note}</p>
              </div>
            )}
          </div>
        )}

        {/* Pot calculator */}
        {event.format === 'tournament' && (
          <PotCalculator eventId={event.id} structure={structure} isHost={isHost} />
        )}

        {/* Tables */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Tables</h2>
            <span className="text-sm text-zinc-400">
              {claimedSeats} of {totalSeats} seats filled
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tables.map((table) => (
              <SeatTable
                key={table.id}
                table={table as never}
                invitee={null}
                onSeatClaimed={() => {}}
                disabled={true} // Host view — read-only seat display
              />
            ))}
          </div>
        </div>

        {/* Invitees */}
        {isHost && invitees.length > 0 && (
          <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-4">
            <h3 className="font-semibold text-white mb-3">Players ({invitees.length})</h3>
            <div className="space-y-2">
              {invitees.map((inv: Invitee) => (
                <div key={inv.id} className="flex items-center justify-between text-sm">
                  <span className="text-zinc-300">{inv.name}</span>
                  <StatusBadge status={inv.rsvp_status} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-zinc-800 rounded-lg p-2.5">
      <div className="text-xs text-zinc-500">{label}</div>
      <div className="font-semibold text-white mt-0.5">{value}</div>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    in: 'bg-green-500/20 text-green-400 border-green-500/30',
    out: 'bg-red-500/20 text-red-400 border-red-500/30',
    waitlisted: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    pending: 'bg-zinc-700 text-zinc-400 border-zinc-600',
  }
  const labels: Record<string, string> = {
    in: '✓ In',
    out: '✗ Out',
    waitlisted: '⏳ Waitlist',
    pending: 'Pending',
  }
  return (
    <span className={`text-xs rounded-full px-2 py-0.5 border ${styles[status] || styles.pending}`}>
      {labels[status] || status}
    </span>
  )
}
