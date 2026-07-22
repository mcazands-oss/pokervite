import EventForm from '@/components/poker/EventForm'
import Link from 'next/link'

export const metadata = {
  title: 'Create a Game — PokerVite',
}

export default function CreatePage() {
  return (
    <main className="min-h-screen">
      {/* Nav */}
      <nav className="border-b border-zinc-800 px-6 py-4 flex items-center gap-4">
        <Link href="/" className="text-zinc-400 hover:text-white transition-colors text-sm">
          ← PokerVite
        </Link>
      </nav>

      <div className="px-4 py-8">
        <EventForm />
      </div>
    </main>
  )
}
