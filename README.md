# PokerVite 🃏

Poker-specific event invitation app. Hosts create games with full custom structure (tournament or cash), share invite links, and guests claim seats on a live visual poker table.

## Setup

### 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) → New project
2. After it's ready, go to **SQL Editor** and run the migration in `supabase/migrations/001_initial.sql`
3. Copy your **Project URL** and **anon key** from Settings → API

### 2. Set Environment Variables on Vercel

In your Vercel project → **Settings → Environment Variables**, add:

| Key | Value |
|-----|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase service role key |
| `NEXT_PUBLIC_APP_URL` | `https://pokervite.com` |

### 3. Connect GitHub Repo to Vercel

1. In Vercel dashboard → **mcazands-oss-compotaro** project (or create a new one)
2. Go to **Settings → Git** → Connect to `mcazands-oss/pokervite`
3. Vercel will auto-deploy on every push

### 4. Enable Supabase Realtime

In your Supabase dashboard → **Database → Replication**:
- Enable realtime for the `seats` and `buyin_log` tables

## Local Development

```bash
cp .env.local.example .env.local  # fill in your Supabase keys
npm install
npm run dev
```

## Architecture

- **Next.js 16** (App Router) — frontend + API routes
- **Supabase** — Postgres + Realtime for live seat updates
- **Tailwind CSS** — dark poker-themed UI
- Mobile-first design

## Routes

| Route | Description |
|-------|-------------|
| `/` | Landing page |
| `/create` | Host creates a game |
| `/event/[id]?host=1` | Host dashboard with invite link |
| `/invite/[slug]` | Guest invite page — claim seats live |

## Key Features

- **Format fork** — Tournament vs Cash game, different fields for each
- **Multi-table** — supports uneven tables (e.g. 8+6 seats)
- **Atomic seat claiming** — PostgreSQL row-level lock prevents double-claiming
- **Real-time** — Supabase Realtime pushes seat status to all guests instantly
- **Live pot calculator** — updates as seats fill and rebuys come in
- **Waitlist** — auto-joinable when tables fill
