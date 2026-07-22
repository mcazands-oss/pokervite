'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Toggle from '@/components/ui/Toggle'
import Textarea from '@/components/ui/Textarea'
import { Plus, Trash2 } from 'lucide-react'

interface TableConfig {
  label: string
  seat_count: number
}

interface PayoutSplit {
  place: number
  percent: number
}

export default function EventForm() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Event basics
  const [title, setTitle] = useState('')
  const [gameType, setGameType] = useState("Texas Hold'em")
  const [format, setFormat] = useState<'tournament' | 'cash'>('tournament')
  const [startsAt, setStartsAt] = useState('')
  const [lateRegClosesAt, setLateRegClosesAt] = useState('')
  const [location, setLocation] = useState('')
  const [hostNote, setHostNote] = useState('')

  // Tables
  const [tables, setTables] = useState<TableConfig[]>([{ label: 'Table 1', seat_count: 8 }])

  // Tournament structure
  const [buyInAmount, setBuyInAmount] = useState('50')
  const [startingChips, setStartingChips] = useState('10000')
  const [rebuysAllowed, setRebuysAllowed] = useState(false)
  const [rebuyCost, setRebuyCost] = useState('50')
  const [rebuyChips, setRebuyChips] = useState('10000')
  const [rebuyWindow, setRebuyWindow] = useState('First 3 levels')
  const [rebuyRuleNote, setRebuyRuleNote] = useState('')
  const [addonsAllowed, setAddonsAllowed] = useState(false)
  const [addonCost, setAddonCost] = useState('25')
  const [addonChips, setAddonChips] = useState('5000')
  const [addonTiming, setAddonTiming] = useState('First break')
  const [blindRaiseMinutes, setBlindRaiseMinutes] = useState('20')
  const [breakSchedule, setBreakSchedule] = useState('')
  const [payoutPlaces, setPayoutPlaces] = useState('3')
  const [payoutAnnouncedLive, setPayoutAnnouncedLive] = useState(false)
  const [payoutSplit, setPayoutSplit] = useState<PayoutSplit[]>([
    { place: 1, percent: 60 },
    { place: 2, percent: 30 },
    { place: 3, percent: 10 },
  ])

  // Cash game structure
  const [blindLevel, setBlindLevel] = useState('$0.25/$0.50')
  const [minBuyIn, setMinBuyIn] = useState('20')
  const [maxBuyIn, setMaxBuyIn] = useState('100')

  function addTable() {
    setTables([...tables, { label: `Table ${tables.length + 1}`, seat_count: 8 }])
  }

  function removeTable(idx: number) {
    if (tables.length <= 1) return
    setTables(tables.filter((_, i) => i !== idx))
  }

  function updateTable(idx: number, field: keyof TableConfig, value: string | number) {
    const next = [...tables]
    next[idx] = { ...next[idx], [field]: value }
    setTables(next)
  }

  function updatePayoutPlaces(n: number) {
    setPayoutPlaces(String(n))
    const current = payoutSplit.slice(0, n)
    while (current.length < n) {
      current.push({ place: current.length + 1, percent: 0 })
    }
    setPayoutSplit(current)
  }

  function updatePayoutPercent(place: number, percent: number) {
    setPayoutSplit(payoutSplit.map((p) => (p.place === place ? { ...p, percent } : p)))
  }

  const totalSeats = tables.reduce((s, t) => s + t.seat_count, 0)
  const payoutTotal = payoutSplit.reduce((s, p) => s + p.percent, 0)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const body = {
        title,
        gameType,
        format,
        startsAt,
        lateRegClosesAt: lateRegClosesAt || null,
        location,
        hostNote,
        tables,
        structure:
          format === 'tournament'
            ? {
                buy_in_amount: parseFloat(buyInAmount) || 0,
                starting_chips: parseInt(startingChips) || 0,
                rebuys_allowed: rebuysAllowed,
                rebuy_cost: rebuysAllowed ? parseFloat(rebuyCost) || 0 : null,
                rebuy_chips: rebuysAllowed ? parseInt(rebuyChips) || 0 : null,
                rebuy_window: rebuysAllowed ? rebuyWindow : null,
                rebuy_rule_note: rebuysAllowed ? rebuyRuleNote : null,
                addons_allowed: addonsAllowed,
                addon_cost: addonsAllowed ? parseFloat(addonCost) || 0 : null,
                addon_chips: addonsAllowed ? parseInt(addonChips) || 0 : null,
                addon_timing: addonsAllowed ? addonTiming : null,
                blind_raise_minutes: parseInt(blindRaiseMinutes) || 20,
                break_schedule: breakSchedule || null,
                payout_places: parseInt(payoutPlaces) || 3,
                payout_split: payoutAnnouncedLive ? null : payoutSplit,
                payout_announced_live: payoutAnnouncedLive,
              }
            : {
                blind_level: blindLevel,
                min_buy_in: parseFloat(minBuyIn) || 0,
                max_buy_in: parseFloat(maxBuyIn) || 0,
                rebuys_allowed: false,
                addons_allowed: false,
                payout_announced_live: false,
              },
      }

      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to create event')
      }

      const { event } = await res.json()
      router.push(`/event/${event.id}?host=1`)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8 max-w-2xl mx-auto pb-16">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">🃏 Create a Game</h1>
        <p className="text-zinc-400 text-sm mt-1">Set up your poker night and share the invite link.</p>
      </div>

      {/* Format Fork */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-white border-b border-zinc-800 pb-2">Game Format</h2>
        <div className="grid grid-cols-2 gap-3">
          {(['tournament', 'cash'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFormat(f)}
              className={`rounded-xl border-2 p-4 text-left transition-all ${
                format === f
                  ? 'border-green-500 bg-green-500/10 text-green-400'
                  : 'border-zinc-700 bg-zinc-800/50 text-zinc-400 hover:border-zinc-500'
              }`}
            >
              <div className="text-2xl mb-1">{f === 'tournament' ? '🏆' : '💵'}</div>
              <div className="font-semibold capitalize">{f}</div>
              <div className="text-xs mt-0.5 opacity-70">
                {f === 'tournament' ? 'Blind levels, payouts, rebuys' : 'Fixed blinds, continuous play'}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Event Basics */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-white border-b border-zinc-800 pb-2">Event Details</h2>

        <Input
          label="Game Title"
          placeholder="Friday Night Poker"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <Select
          label="Game Type"
          value={gameType}
          onChange={(e) => setGameType(e.target.value)}
          options={[
            { value: "Texas Hold'em", label: "Texas Hold'em" },
            { value: 'Omaha', label: 'Omaha' },
            { value: 'Mixed', label: 'Mixed' },
            { value: 'Other', label: 'Other' },
          ]}
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Date & Start Time"
            type="datetime-local"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
            required
          />
          <Input
            label="Late Reg Closes At"
            type="datetime-local"
            value={lateRegClosesAt}
            onChange={(e) => setLateRegClosesAt(e.target.value)}
            hint="Optional"
          />
        </div>

        <Input
          label="Location"
          placeholder="123 Main St, Chicago IL"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />

        <Textarea
          label="Host Note"
          placeholder="House rules, rebuy policy, what to bring..."
          value={hostNote}
          onChange={(e) => setHostNote(e.target.value)}
          rows={3}
          hint="Players will see this on the invite page."
        />
      </section>

      {/* Tables */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
          <h2 className="text-lg font-semibold text-white">Tables</h2>
          <span className="text-sm text-zinc-400">{totalSeats} total seats</span>
        </div>

        <div className="space-y-3">
          {tables.map((table, idx) => (
            <div key={idx} className="flex items-end gap-3 bg-zinc-800/50 rounded-xl p-4 border border-zinc-700">
              <div className="flex-1">
                <Input
                  label={`Table ${idx + 1} Label`}
                  value={table.label}
                  onChange={(e) => updateTable(idx, 'label', e.target.value)}
                  placeholder={`Table ${idx + 1}`}
                />
              </div>
              <div className="w-28">
                <Input
                  label="Seats"
                  type="number"
                  min={2}
                  max={12}
                  value={table.seat_count}
                  onChange={(e) => updateTable(idx, 'seat_count', parseInt(e.target.value) || 8)}
                />
              </div>
              <button
                type="button"
                onClick={() => removeTable(idx)}
                disabled={tables.length <= 1}
                className="mb-0.5 p-2 text-zinc-500 hover:text-red-400 disabled:opacity-30 transition-colors"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>

        <Button type="button" variant="secondary" size="sm" onClick={addTable} className="w-full">
          <Plus size={16} />
          Add Table
        </Button>
      </section>

      {/* Tournament Structure */}
      {format === 'tournament' && (
        <>
          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-white border-b border-zinc-800 pb-2">Buy-In & Chips</h2>

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Buy-In Amount ($)"
                type="number"
                min={0}
                step={5}
                value={buyInAmount}
                onChange={(e) => setBuyInAmount(e.target.value)}
                placeholder="50"
              />
              <Input
                label="Starting Chips"
                type="number"
                min={0}
                step={500}
                value={startingChips}
                onChange={(e) => setStartingChips(e.target.value)}
                placeholder="10000"
              />
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-white border-b border-zinc-800 pb-2">Rebuys & Add-Ons</h2>

            <Toggle
              checked={rebuysAllowed}
              onChange={setRebuysAllowed}
              label="Rebuys Allowed"
              description="Players can re-enter during the rebuy window"
            />

            {rebuysAllowed && (
              <div className="space-y-3 pl-4 border-l-2 border-zinc-700">
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Rebuy Cost ($)"
                    type="number"
                    min={0}
                    value={rebuyCost}
                    onChange={(e) => setRebuyCost(e.target.value)}
                  />
                  <Input
                    label="Rebuy Chips"
                    type="number"
                    min={0}
                    value={rebuyChips}
                    onChange={(e) => setRebuyChips(e.target.value)}
                  />
                </div>
                <Input
                  label="Rebuy Window"
                  placeholder="e.g. First 3 levels"
                  value={rebuyWindow}
                  onChange={(e) => setRebuyWindow(e.target.value)}
                />
                <Input
                  label="Rebuy Rule Note"
                  placeholder="e.g. Must be broke to rebuy"
                  value={rebuyRuleNote}
                  onChange={(e) => setRebuyRuleNote(e.target.value)}
                />
              </div>
            )}

            <Toggle
              checked={addonsAllowed}
              onChange={setAddonsAllowed}
              label="Add-Ons Allowed"
              description="Players can purchase extra chips at a set time"
            />

            {addonsAllowed && (
              <div className="space-y-3 pl-4 border-l-2 border-zinc-700">
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Add-On Cost ($)"
                    type="number"
                    min={0}
                    value={addonCost}
                    onChange={(e) => setAddonCost(e.target.value)}
                  />
                  <Input
                    label="Add-On Chips"
                    type="number"
                    min={0}
                    value={addonChips}
                    onChange={(e) => setAddonChips(e.target.value)}
                  />
                </div>
                <Input
                  label="Add-On Timing"
                  placeholder="e.g. First break only"
                  value={addonTiming}
                  onChange={(e) => setAddonTiming(e.target.value)}
                />
              </div>
            )}
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-white border-b border-zinc-800 pb-2">Blind Structure</h2>

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Blind Raise Interval (min)"
                type="number"
                min={5}
                value={blindRaiseMinutes}
                onChange={(e) => setBlindRaiseMinutes(e.target.value)}
                placeholder="20"
              />
              <Input
                label="Break Schedule"
                placeholder="Every 2 levels"
                value={breakSchedule}
                onChange={(e) => setBreakSchedule(e.target.value)}
                hint="Optional"
              />
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-white border-b border-zinc-800 pb-2">Payouts</h2>

            <Toggle
              checked={payoutAnnouncedLive}
              onChange={setPayoutAnnouncedLive}
              label="Announce payouts live"
              description="Count the pot at the end and announce splits in person"
            />

            {!payoutAnnouncedLive && (
              <div className="space-y-3">
                <div className="w-32">
                  <Input
                    label="Paid Places"
                    type="number"
                    min={1}
                    max={10}
                    value={payoutPlaces}
                    onChange={(e) => updatePayoutPlaces(parseInt(e.target.value) || 1)}
                  />
                </div>

                <div className="space-y-2">
                  {payoutSplit.map((p) => (
                    <div key={p.place} className="flex items-center gap-3">
                      <span className="text-sm text-zinc-400 w-16">
                        {p.place === 1 ? '🥇' : p.place === 2 ? '🥈' : p.place === 3 ? '🥉' : `${p.place}th`} Place
                      </span>
                      <div className="flex-1">
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          value={p.percent}
                          onChange={(e) => updatePayoutPercent(p.place, parseFloat(e.target.value) || 0)}
                          className="w-24"
                        />
                      </div>
                      <span className="text-zinc-500 text-sm">%</span>
                    </div>
                  ))}
                  <p
                    className={`text-xs ${payoutTotal === 100 ? 'text-green-400' : 'text-yellow-400'}`}
                  >
                    Total: {payoutTotal}% {payoutTotal !== 100 && '(must equal 100%)'}
                  </p>
                </div>
              </div>
            )}
          </section>
        </>
      )}

      {/* Cash Game Structure */}
      {format === 'cash' && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-white border-b border-zinc-800 pb-2">Cash Game Structure</h2>

          <Input
            label="Blind Level"
            placeholder="$0.25/$0.50"
            value={blindLevel}
            onChange={(e) => setBlindLevel(e.target.value)}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Min Buy-In ($)"
              type="number"
              min={0}
              value={minBuyIn}
              onChange={(e) => setMinBuyIn(e.target.value)}
            />
            <Input
              label="Max Buy-In ($)"
              type="number"
              min={0}
              value={maxBuyIn}
              onChange={(e) => setMaxBuyIn(e.target.value)}
            />
          </div>
        </section>
      )}

      {/* Error */}
      {error && (
        <div className="rounded-lg bg-red-900/30 border border-red-700 p-3 text-red-400 text-sm">{error}</div>
      )}

      {/* Submit */}
      <Button type="submit" size="lg" loading={loading} className="w-full">
        Create Game & Get Invite Link
      </Button>
    </form>
  )
}
