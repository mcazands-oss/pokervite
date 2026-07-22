'use client'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import SeatTable from '@/components/poker/SeatTable'
import PotCalculator from '@/components/poker/PotCalculator'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { formatDate, formatTime, formatCurrency } from '@/lib/utils'
import type { EventWithDetails, Invitee, Seat, Table } from '@/types/database'
import { MapPin, Clock, Users } from 'lucide-react'

interface Props {
  event: EventWithDetails
}

type Step = 'identity' | 'seats' | 'waitlist' | 'confirmed'

export default function InvitePage({ event: initialEvent }: Props) {
  const [event, setEvent] = useState(initialEvent)
  const [step, setStep] = useState<Step>('identity')
  const [name, setName] = useState('')
  const [contact, setContact] = useState('')
  const [invitee, setInvitee] = useState<Invitee | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mySeatId, setMySeatId] = useState<string | null>(null)

  const structure = event.game_structure
  const tables = event.tables || []

  const totalSeats = tables.reduce((s: number, t: Table & { seats: Seat[] }) => s + t.seat_count, 0)
  const openSeats = tables.reduce(
    (s: number, t: Table & { seats: Seat[] }) => s + t.seats.filter((seat: Seat) => seat.status === 'open').length,
    0
  )
  const allFull = openSeats === 0

  // Subscribe to seat changes for live updates
  useEffect(() => {
    const tableIds = tables.map((t) => t.id)
    if (!tableIds.length) return

    const channel = supabase
      .channel(`event:${event.id}:seats`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'seats' },
        (payload) => {
          setEvent((prev) => ({
            ...prev,
            tables: prev.tables.map((t) => ({
              ...t,
              seats: t.seats.map((s) =>
                s.id === payload.new.id ? (payload.new as Seat) : s
              ),
            })),
          }))
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [event.id, tables])

  async function handleIdentity(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return

    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/invitees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_id: event.id, name: name.trim(), contact: contact.trim() }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to register')

      setInvitee(data.invitee)

      if (!data.hasOpenSeats) {
        setStep('waitlist')
      } else {
        setStep('seats')
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  async function handleWaitlist() {
    if (!invitee) return
    setLoading(true)
    try {
      await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_id: event.id, name, contact }),
      })
      setStep('confirmed')
    } finally {
      setLoading(false)
    }
  }

  function handleSeatClaimed(seatId: string) {
    setMySeatId(seatId)
    setStep('confirmed')
  }

  return (
    <main className="min-h-screen">
      {/* Header */}
      <div className="bg-gradient-to-b from-green-950/40 to-transparent border-b border-zinc-800">
        <div className="max-w-2xl mx-auto px-4 py-8">
          <div className="flex items-start gap-3">
            <span className="text-4xl">🃏</span>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">{event.title}</h1>
              <div className="space-y-1.5 mt-2">
                <div className="flex items-center gap-2 text-zinc-400 text-sm">
                  <Clock size={14} />
                  <span>{formatDate(event.starts_at)} at {formatTime(event.starts_at)}</span>
                </div>
                {event.location && (
                  <div className="flex items-center gap-2 text-zinc-400 text-sm">
                    <MapPin size={14} />
                    <span>{event.location}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-zinc-400 text-sm">
                  <Users size={14} />
                  <span>
                    {openSeats > 0 ? (
                      <span className="text-green-400 font-medium">{openSeats} seats open</span>
                    ) : (
                      <span className="text-red-400 font-medium">Tables full</span>
                    )}{' '}
                    · {totalSeats} total
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Game structure pills */}
          <div className="flex flex-wrap gap-2 mt-4">
            <Pill>{event.game_type}</Pill>
            <Pill>{event.format === 'tournament' ? '🏆 Tournament' : '💵 Cash Game'}</Pill>
            {structure?.buy_in_amount != null && event.format === 'tournament' && (
              <Pill>Buy-in: {formatCurrency(structure.buy_in_amount)}</Pill>
            )}
            {structure?.blind_level && event.format === 'cash' && (
              <Pill>Blinds: {structure.blind_level}</Pill>
            )}
            {structure?.rebuys_allowed && <Pill>Rebuys ✓</Pill>}
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Step: Enter name */}
        {step === 'identity' && (
          <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-6">
            <h2 className="text-lg font-semibold text-white mb-4">Who are you?</h2>
            <form onSubmit={handleIdentity} className="space-y-4">
              <Input
                label="Your Name"
                placeholder="John Smith"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoFocus
              />
              <Input
                label="Email or Phone (optional)"
                placeholder="for seat notifications"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
              />
              {error && (
                <p className="text-red-400 text-sm">{error}</p>
              )}
              <Button type="submit" loading={loading} className="w-full" size="lg">
                See Available Seats
              </Button>
            </form>
          </div>
        )}

        {/* Step: Claim a seat */}
        {step === 'seats' && invitee && (
          <>
            <div className="bg-zinc-900 rounded-2xl border border-green-800/40 p-4">
              <p className="text-sm text-zinc-300">
                👋 Hey <span className="text-white font-semibold">{invitee.name}</span>! Tap any open seat to claim it.
              </p>
            </div>

            <div className="space-y-4">
              {/* Combined header */}
              <div className="text-center text-sm text-zinc-400">
                <span className="text-white font-semibold">{openSeats}</span> of{' '}
                <span className="text-white font-semibold">{totalSeats}</span> seats available
              </div>

              {tables.map((table) => (
                <SeatTable
                  key={table.id}
                  table={table as never}
                  invitee={invitee}
                  onSeatClaimed={handleSeatClaimed}
                  disabled={allFull && !mySeatId}
                />
              ))}
            </div>
          </>
        )}

        {/* Step: Tables full — join waitlist */}
        {step === 'waitlist' && invitee && (
          <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-6 text-center">
            <div className="text-5xl mb-4">😔</div>
            <h2 className="text-xl font-semibold text-white mb-2">Tables are full</h2>
            <p className="text-zinc-400 text-sm mb-6">
              All {totalSeats} seats have been claimed. Join the waitlist and we&apos;ll notify you
              immediately if a seat opens up.
            </p>
            {error && <p className="text-red-400 text-sm mb-4">{error}</p>}
            <Button onClick={handleWaitlist} loading={loading} className="w-full" size="lg">
              Join Waitlist
            </Button>
          </div>
        )}

        {/* Step: Confirmed */}
        {step === 'confirmed' && (
          <div className="bg-zinc-900 rounded-2xl border border-green-800/40 p-6 text-center">
            <div className="text-5xl mb-4">{mySeatId ? '🎉' : '⏳'}</div>
            <h2 className="text-xl font-semibold text-white mb-2">
              {mySeatId ? "You're in!" : "You're on the waitlist"}
            </h2>
            <p className="text-zinc-400 text-sm">
              {mySeatId
                ? `Seat claimed, ${invitee?.name}. See you at the table!`
                : "We'll reach out the moment a seat opens up."}
            </p>
            {event.host_note && (
              <div className="mt-4 p-3 bg-zinc-800 rounded-lg text-left">
                <p className="text-xs text-zinc-500 font-medium mb-1">HOST NOTE</p>
                <p className="text-sm text-zinc-300 whitespace-pre-line">{event.host_note}</p>
              </div>
            )}
          </div>
        )}

        {/* Game structure details (always visible after identity) */}
        {step !== 'identity' && structure && (
          <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-4">
            <h3 className="font-semibold text-white mb-3">Game Details</h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {event.format === 'tournament' && (
                <>
                  {structure.buy_in_amount != null && (
                    <Detail label="Buy-In" value={formatCurrency(structure.buy_in_amount)} />
                  )}
                  {structure.starting_chips != null && (
                    <Detail label="Starting Chips" value={structure.starting_chips.toLocaleString()} />
                  )}
                  {structure.blind_raise_minutes != null && (
                    <Detail label="Blind Levels" value={`Every ${structure.blind_raise_minutes} min`} />
                  )}
                  {structure.rebuys_allowed && (
                    <Detail
                      label="Rebuys"
                      value={`${formatCurrency(structure.rebuy_cost)} · ${structure.rebuy_window || 'ask host'}`}
                    />
                  )}
                  {structure.addons_allowed && (
                    <Detail
                      label="Add-On"
                      value={`${formatCurrency(structure.addon_cost)} · ${structure.addon_timing || 'ask host'}`}
                    />
                  )}
                  {structure.payout_places != null && !structure.payout_announced_live && (
                    <Detail label="Paid Places" value={`Top ${structure.payout_places}`} />
                  )}
                  {structure.payout_announced_live && (
                    <Detail label="Payouts" value="Announced live" />
                  )}
                </>
              )}
              {event.format === 'cash' && (
                <>
                  {structure.blind_level && <Detail label="Blinds" value={structure.blind_level} />}
                  {structure.min_buy_in != null && (
                    <Detail label="Min Buy-In" value={formatCurrency(structure.min_buy_in)} />
                  )}
                  {structure.max_buy_in != null && (
                    <Detail label="Max Buy-In" value={formatCurrency(structure.max_buy_in)} />
                  )}
                </>
              )}
            </div>
            {event.host_note && (
              <div className="mt-3 pt-3 border-t border-zinc-800">
                <p className="text-xs text-zinc-500 font-medium mb-1">HOST NOTE</p>
                <p className="text-sm text-zinc-300 whitespace-pre-line">{event.host_note}</p>
              </div>
            )}
          </div>
        )}

        {/* Live pot calculator (visible to guests in read-only mode) */}
        {step !== 'identity' && event.format === 'tournament' && (
          <PotCalculator eventId={event.id} structure={structure} isHost={false} />
        )}
      </div>
    </main>
  )
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-xs bg-zinc-800 border border-zinc-700 text-zinc-300 rounded-full px-3 py-1">
      {children}
    </span>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-zinc-500 text-xs">{label}</p>
      <p className="text-zinc-200 font-medium">{value}</p>
    </div>
  )
}
