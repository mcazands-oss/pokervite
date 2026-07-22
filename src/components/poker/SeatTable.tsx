'use client'
import { useEffect, useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type { Seat, Table, Invitee } from '@/types/database'
import { cn } from '@/lib/utils'

interface SeatTableProps {
  table: Table & { seats: Seat[] }
  invitee: Invitee | null
  onSeatClaimed: (seatId: string) => void
  disabled?: boolean // all tables full → waitlist mode
}

export default function SeatTable({ table, invitee, onSeatClaimed, disabled }: SeatTableProps) {
  const [seats, setSeats] = useState<Seat[]>(table.seats)
  const [claiming, setClaiming] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Subscribe to real-time seat updates
  useEffect(() => {
    const channel = supabase
      .channel(`seats:table:${table.id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'seats', filter: `table_id=eq.${table.id}` },
        (payload) => {
          setSeats((prev) =>
            prev.map((s) => (s.id === payload.new.id ? (payload.new as Seat) : s))
          )
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [table.id])

  const mySeat = invitee ? seats.find((s) => s.claimed_by === invitee.id) : null
  const openCount = seats.filter((s) => s.status === 'open').length

  const claimSeat = useCallback(
    async (seatId: string) => {
      if (!invitee || claiming) return
      setClaiming(seatId)
      setError(null)

      try {
        const res = await fetch('/api/seats/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ seat_id: seatId, invitee_id: invitee.id, invitee_name: invitee.name }),
        })

        const data = await res.json()
        if (!data.success) {
          setError(data.error || 'Seat already taken — try another!')
          // Refresh seats
          const { data: fresh } = await supabase.from('seats').select('*').eq('table_id', table.id)
          if (fresh) setSeats(fresh as Seat[])
        } else {
          onSeatClaimed(seatId)
        }
      } catch {
        setError('Connection error. Please try again.')
      } finally {
        setClaiming(null)
      }
    },
    [invitee, claiming, table.id, onSeatClaimed]
  )

  // Arrange seats in a poker oval layout
  const seatCount = seats.length
  const arranged = arrangeSeatPositions(seatCount)

  return (
    <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-4">
      {/* Table header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-white">{table.label || `Table ${table.table_number}`}</h3>
        <span className="text-sm text-zinc-400">
          {openCount} of {seatCount} open
        </span>
      </div>

      {/* Visual poker table */}
      <div className="relative w-full" style={{ paddingBottom: '60%' }}>
        {/* Table felt */}
        <div className="absolute inset-4 rounded-[50%] bg-green-900 border-4 border-amber-700 shadow-inner flex items-center justify-center">
          <div className="text-center">
            <div className="text-xs text-green-600 font-medium uppercase tracking-widest">PokerVite</div>
          </div>
        </div>

        {/* Seats around the table */}
        {arranged.map((pos, idx) => {
          const seat = seats[idx]
          if (!seat) return null

          const isOpen = seat.status === 'open'
          const isMine = invitee && seat.claimed_by === invitee.id
          const isLoading = claiming === seat.id

          return (
            <div
              key={seat.id}
              className="absolute"
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                transform: 'translate(-50%, -50%)',
              }}
            >
              <button
                onClick={() => isOpen && !mySeat && !disabled && claimSeat(seat.id)}
                disabled={!isOpen || !!mySeat || disabled || isLoading}
                title={
                  isMine
                    ? 'Your seat'
                    : isOpen
                    ? 'Click to claim this seat'
                    : 'Seat taken'
                }
                className={cn(
                  'w-10 h-10 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-all shadow-lg',
                  isMine
                    ? 'bg-green-500 border-green-400 text-white scale-110'
                    : isOpen && !mySeat && !disabled
                    ? 'bg-zinc-700 border-zinc-500 text-zinc-300 hover:bg-green-700 hover:border-green-500 hover:scale-105 cursor-pointer'
                    : isOpen
                    ? 'bg-zinc-700 border-zinc-600 text-zinc-500 cursor-not-allowed'
                    : 'bg-zinc-800 border-zinc-700 text-zinc-600 cursor-not-allowed'
                )}
              >
                {isLoading ? (
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : isMine ? (
                  '✓'
                ) : isOpen ? (
                  seat.seat_number
                ) : (
                  '●'
                )}
              </button>
            </div>
          )
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 mt-3 text-xs text-zinc-500">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-zinc-700 border border-zinc-500 inline-block" />
          Open
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-zinc-800 border border-zinc-700 inline-block" />
          Taken
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-green-500 border border-green-400 inline-block" />
          You
        </span>
      </div>

      {/* Seat claim error */}
      {error && (
        <div className="mt-3 rounded-lg bg-red-900/30 border border-red-700 p-2 text-red-400 text-xs">
          {error}
        </div>
      )}
    </div>
  )
}

// Calculate seat positions around a poker-table oval
function arrangeSeatPositions(count: number) {
  const positions: { x: number; y: number }[] = []
  // Oval: center at (50, 50), rx ≈ 46%, ry ≈ 40%
  const cx = 50
  const cy = 50
  const rx = 45
  const ry = 37

  for (let i = 0; i < count; i++) {
    // Start from top, go clockwise
    const angle = (i / count) * 2 * Math.PI - Math.PI / 2
    positions.push({
      x: cx + rx * Math.cos(angle),
      y: cy + ry * Math.sin(angle),
    })
  }
  return positions
}
