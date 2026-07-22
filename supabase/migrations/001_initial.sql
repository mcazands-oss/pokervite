-- PokerVite Initial Schema

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- Events table
create table events (
  id uuid primary key default gen_random_uuid(),
  host_id text not null, -- simple token for now (no auth required for MVP)
  title text not null,
  game_type text not null default 'Texas Hold''em', -- Texas Hold'em | Omaha | Mixed | Other
  format text not null default 'tournament', -- tournament | cash
  starts_at timestamptz not null,
  late_reg_closes_at timestamptz,
  location text,
  host_note text,
  invite_slug text unique not null, -- short slug for guest invite URL
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Game structure (one per event)
create table game_structure (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade unique,
  -- Tournament fields
  buy_in_amount numeric(10,2),
  starting_chips integer,
  rebuys_allowed boolean not null default false,
  rebuy_cost numeric(10,2),
  rebuy_chips integer,
  rebuy_window text,
  rebuy_rule_note text,
  addons_allowed boolean not null default false,
  addon_cost numeric(10,2),
  addon_chips integer,
  addon_timing text,
  blind_raise_minutes integer,
  break_schedule text,
  payout_places integer,
  payout_split jsonb, -- array of percentages OR null for "announced live"
  payout_announced_live boolean not null default false,
  -- Cash game fields
  blind_level text,
  min_buy_in numeric(10,2),
  max_buy_in numeric(10,2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Tables (one event has one or more physical tables)
create table tables (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  table_number integer not null,
  label text,
  seat_count integer not null default 8,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Seats (each table has N seats)
create table seats (
  id uuid primary key default gen_random_uuid(),
  table_id uuid not null references tables(id) on delete cascade,
  seat_number integer not null,
  status text not null default 'open', -- open | claimed
  claimed_by uuid, -- references invitees.id
  claimed_at timestamptz,
  unique(table_id, seat_number)
);

-- Invitees
create table invitees (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  name text not null,
  contact text, -- email or phone
  rsvp_status text not null default 'pending', -- pending | in | out | waitlisted
  created_at timestamptz not null default now()
);

-- Waitlist
create table waitlist (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  invitee_id uuid not null references invitees(id) on delete cascade,
  position integer not null,
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  unique(event_id, invitee_id)
);

-- Buy-in log (feeds live pot calculator)
create table buyin_log (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  player_id uuid references invitees(id),
  player_name text, -- fallback if no invitee record
  type text not null, -- buy_in | rebuy | addon
  amount numeric(10,2) not null,
  logged_at timestamptz not null default now()
);

-- Saved structures (so hosts can reuse their weekly game setup)
create table saved_structures (
  id uuid primary key default gen_random_uuid(),
  host_id text not null,
  name text not null,
  structure jsonb not null,
  created_at timestamptz not null default now()
);

-- Indexes
create index on events(host_id);
create index on events(invite_slug);
create index on tables(event_id);
create index on seats(table_id);
create index on seats(claimed_by);
create index on invitees(event_id);
create index on waitlist(event_id);
create index on buyin_log(event_id);

-- RLS: enable but keep permissive for MVP (no auth yet)
alter table events enable row level security;
alter table game_structure enable row level security;
alter table tables enable row level security;
alter table seats enable row level security;
alter table invitees enable row level security;
alter table waitlist enable row level security;
alter table buyin_log enable row level security;
alter table saved_structures enable row level security;

-- Permissive policies (MVP — tighten post-launch with auth)
create policy "public read events" on events for select using (true);
create policy "public insert events" on events for insert with check (true);
create policy "public update events" on events for update using (true);

create policy "public read game_structure" on game_structure for select using (true);
create policy "public insert game_structure" on game_structure for insert with check (true);
create policy "public update game_structure" on game_structure for update using (true);

create policy "public read tables" on tables for select using (true);
create policy "public insert tables" on tables for insert with check (true);
create policy "public update tables" on tables for update using (true);

create policy "public read seats" on seats for select using (true);
create policy "public insert seats" on seats for insert with check (true);
create policy "public update seats" on seats for update using (true);

create policy "public read invitees" on invitees for select using (true);
create policy "public insert invitees" on invitees for insert with check (true);
create policy "public update invitees" on invitees for update using (true);

create policy "public read waitlist" on waitlist for select using (true);
create policy "public insert waitlist" on waitlist for insert with check (true);
create policy "public update waitlist" on waitlist for update using (true);

create policy "public read buyin_log" on buyin_log for select using (true);
create policy "public insert buyin_log" on buyin_log for insert with check (true);

create policy "public read saved_structures" on saved_structures for select using (true);
create policy "public insert saved_structures" on saved_structures for insert with check (true);
create policy "public update saved_structures" on saved_structures for update using (true);
create policy "public delete saved_structures" on saved_structures for delete using (true);

-- Function to atomically claim a seat (prevents double-claiming)
create or replace function claim_seat(
  p_seat_id uuid,
  p_invitee_id uuid,
  p_invitee_name text
)
returns json
language plpgsql
as $$
declare
  v_seat seats%rowtype;
  v_invitee invitees%rowtype;
begin
  -- Lock the row
  select * into v_seat from seats where id = p_seat_id for update;
  
  if not found then
    return json_build_object('success', false, 'error', 'Seat not found');
  end if;
  
  if v_seat.status != 'open' then
    return json_build_object('success', false, 'error', 'Seat already taken');
  end if;
  
  -- Claim it
  update seats
    set status = 'claimed',
        claimed_by = p_invitee_id,
        claimed_at = now()
    where id = p_seat_id;
  
  -- Update invitee rsvp status
  update invitees set rsvp_status = 'in' where id = p_invitee_id;
  
  -- Log the buy-in
  insert into buyin_log (event_id, player_id, player_name, type, amount)
  select 
    e.id,
    p_invitee_id,
    p_invitee_name,
    'buy_in',
    coalesce(gs.buy_in_amount, 0)
  from seats s
  join tables t on t.id = s.table_id
  join events e on e.id = t.event_id
  left join game_structure gs on gs.event_id = e.id
  where s.id = p_seat_id;
  
  return json_build_object('success', true);
end;
$$;
