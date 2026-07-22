import Link from 'next/link'
import Button from '@/components/ui/Button'

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col">
      {/* Nav */}
      <nav className="border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🃏</span>
          <span className="font-bold text-lg text-white">PokerVite</span>
        </div>
        <Link href="/create">
          <Button size="sm">Host a Game</Button>
        </Link>
      </nav>

      {/* Hero */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="inline-flex items-center gap-2 bg-green-500/10 border border-green-500/20 rounded-full px-4 py-1.5 text-green-400 text-sm mb-8">
          <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
          Live seat claiming
        </div>

        <h1 className="text-4xl sm:text-6xl font-bold text-white mb-6 leading-tight">
          Poker night,{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-500">
            organized
          </span>
        </h1>

        <p className="text-zinc-400 text-lg sm:text-xl max-w-xl mb-10">
          Set up your home game structure, share an invite link, and watch guests claim seats in real time. No more group-text chaos.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <Link href="/create">
            <Button size="lg">
              🃏 Create a Game
            </Button>
          </Link>
        </div>

        {/* Features grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-20 max-w-3xl w-full text-left">
          {features.map((f) => (
            <div key={f.title} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
              <div className="text-3xl mb-3">{f.emoji}</div>
              <h3 className="font-semibold text-white mb-1">{f.title}</h3>
              <p className="text-zinc-400 text-sm">{f.desc}</p>
            </div>
          ))}
        </div>

        {/* No money disclaimer */}
        <p className="mt-16 text-xs text-zinc-600 max-w-sm">
          PokerVite tracks game logistics only. No money is collected or moved through this app.
          Cash is host-managed.
        </p>
      </div>
    </main>
  )
}

const features = [
  {
    emoji: '🪑',
    title: 'Live Seat Map',
    desc: 'Guests see a real-time poker table and tap to claim their seat. One seat, one winner — no double-booking.',
  },
  {
    emoji: '🏆',
    title: 'Custom Structures',
    desc: 'Tournament or cash game. Set buy-ins, blinds, rebuys, add-ons, and payouts exactly how you run it.',
  },
  {
    emoji: '💰',
    title: 'Live Pot Calculator',
    desc: 'The pot updates as seats fill and rebuys come in. Know the payout splits before the final hand.',
  },
]
