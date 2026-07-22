'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { BuyinLog, GameStructure } from '@/types/database'
import { formatCurrency } from '@/lib/utils'
import Button from '@/components/ui/Button'
import { Plus } from 'lucide-react'

interface PotCalculatorProps {
  eventId: string
  structure: GameStructure | null
  isHost: boolean
}

export default function PotCalculator({ eventId, structure, isHost }: PotCalculatorProps) {
  const [log, setLog] = useState<BuyinLog[]>([])
  const [adding, setAdding] = useState<'rebuy' | 'addon' | null>(null)

  useEffect(() => {
    // Load initial log
    supabase
      .from('buyin_log')
      .select('*')
      .eq('event_id', eventId)
      .order('logged_at', { ascending: false })
      .then(({ data }) => {
        if (data) setLog(data as BuyinLog[])
      })

    // Subscribe to new entries
    const channel = supabase
      .channel(`buyin_log:${eventId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'buyin_log', filter: `event_id=eq.${eventId}` },
        (payload) => {
          setLog((prev) => [payload.new as BuyinLog, ...prev])
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [eventId])

  const total = log.reduce((s, e) => s + e.amount, 0)
  const buyIns = log.filter((e) => e.type === 'buy_in')
  const rebuys = log.filter((e) => e.type === 'rebuy')
  const addons = log.filter((e) => e.type === 'addon')

  async function logEntry(type: 'rebuy' | 'addon') {
    const amount =
      type === 'rebuy' ? (structure?.rebuy_cost ?? 0) : (structure?.addon_cost ?? 0)

    setAdding(type)
    try {
      await fetch('/api/buyin-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_id: eventId, type, amount }),
      })
    } finally {
      setAdding(null)
    }
  }

  // Calculate payout amounts if we have a split
  const payoutSplit = structure?.payout_split as { place: number; percent: number }[] | null

  return (
    <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-white">💰 Live Pot</h3>
        <span className="text-2xl font-bold text-green-400">{formatCurrency(total)}</span>
      </div>

      {/* Breakdown */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-zinc-800 rounded-lg p-2">
          <div className="text-xs text-zinc-500">Buy-ins</div>
          <div className="font-semibold text-white">{buyIns.length}</div>
          <div className="text-xs text-green-400">{formatCurrency(buyIns.reduce((s, e) => s + e.amount, 0))}</div>
        </div>
        <div className="bg-zinc-800 rounded-lg p-2">
          <div className="text-xs text-zinc-500">Rebuys</div>
          <div className="font-semibold text-white">{rebuys.length}</div>
          <div className="text-xs text-green-400">{formatCurrency(rebuys.reduce((s, e) => s + e.amount, 0))}</div>
        </div>
        <div className="bg-zinc-800 rounded-lg p-2">
          <div className="text-xs text-zinc-500">Add-ons</div>
          <div className="font-semibold text-white">{addons.length}</div>
          <div className="text-xs text-green-400">{formatCurrency(addons.reduce((s, e) => s + e.amount, 0))}</div>
        </div>
      </div>

      {/* Projected payouts */}
      {payoutSplit && payoutSplit.length > 0 && total > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-zinc-400 uppercase tracking-wide">Projected Payouts</p>
          {payoutSplit.map((p) => (
            <div key={p.place} className="flex items-center justify-between text-sm">
              <span className="text-zinc-300">
                {p.place === 1 ? '🥇' : p.place === 2 ? '🥈' : p.place === 3 ? '🥉' : `${p.place}th`}{' '}
                Place ({p.percent}%)
              </span>
              <span className="font-semibold text-green-400">
                {formatCurrency(Math.floor((total * p.percent) / 100))}
              </span>
            </div>
          ))}
        </div>
      )}

      {structure?.payout_announced_live && (
        <p className="text-xs text-zinc-500 italic">Payouts will be announced live.</p>
      )}

      {/* Host actions */}
      {isHost && (
        <div className="pt-2 border-t border-zinc-800 space-y-2">
          <p className="text-xs text-zinc-500 font-medium uppercase tracking-wide">Log Entry</p>
          <div className="flex gap-2">
            {structure?.rebuys_allowed && (
              <Button
                size="sm"
                variant="secondary"
                loading={adding === 'rebuy'}
                onClick={() => logEntry('rebuy')}
                className="flex-1"
              >
                <Plus size={14} />
                Rebuy {structure.rebuy_cost ? formatCurrency(structure.rebuy_cost) : ''}
              </Button>
            )}
            {structure?.addons_allowed && (
              <Button
                size="sm"
                variant="secondary"
                loading={adding === 'addon'}
                onClick={() => logEntry('addon')}
                className="flex-1"
              >
                <Plus size={14} />
                Add-on {structure.addon_cost ? formatCurrency(structure.addon_cost) : ''}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
