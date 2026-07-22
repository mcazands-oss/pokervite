import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'PokerVite — Home Poker Game Invites',
  description: 'The easiest way to organize your home poker game. Set up the structure, share the link, and watch seats fill in real time.',
  openGraph: {
    title: 'PokerVite',
    description: 'Home poker game invites with live seat claiming.',
    siteName: 'PokerVite',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-zinc-950 text-white min-h-screen antialiased`}>
        {children}
      </body>
    </html>
  )
}
