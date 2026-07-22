export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export interface Database {
  public: {
    Tables: {
      events: {
        Row: {
          id: string
          host_id: string
          title: string
          game_type: string
          format: 'tournament' | 'cash'
          starts_at: string
          late_reg_closes_at: string | null
          location: string | null
          host_note: string | null
          invite_slug: string
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['events']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['events']['Insert']>
      }
      game_structure: {
        Row: {
          id: string
          event_id: string
          buy_in_amount: number | null
          starting_chips: number | null
          rebuys_allowed: boolean
          rebuy_cost: number | null
          rebuy_chips: number | null
          rebuy_window: string | null
          rebuy_rule_note: string | null
          addons_allowed: boolean
          addon_cost: number | null
          addon_chips: number | null
          addon_timing: string | null
          blind_raise_minutes: number | null
          break_schedule: string | null
          payout_places: number | null
          payout_split: Json | null
          payout_announced_live: boolean
          blind_level: string | null
          min_buy_in: number | null
          max_buy_in: number | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['game_structure']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['game_structure']['Insert']>
      }
      tables: {
        Row: {
          id: string
          event_id: string
          table_number: number
          label: string | null
          seat_count: number
          is_active: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['tables']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['tables']['Insert']>
      }
      seats: {
        Row: {
          id: string
          table_id: string
          seat_number: number
          status: 'open' | 'claimed'
          claimed_by: string | null
          claimed_at: string | null
        }
        Insert: Omit<Database['public']['Tables']['seats']['Row'], 'id'>
        Update: Partial<Database['public']['Tables']['seats']['Insert']>
      }
      invitees: {
        Row: {
          id: string
          event_id: string
          name: string
          contact: string | null
          rsvp_status: 'pending' | 'in' | 'out' | 'waitlisted'
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['invitees']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['invitees']['Insert']>
      }
      waitlist: {
        Row: {
          id: string
          event_id: string
          invitee_id: string
          position: number
          notified_at: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['waitlist']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['waitlist']['Insert']>
      }
      buyin_log: {
        Row: {
          id: string
          event_id: string
          player_id: string | null
          player_name: string | null
          type: 'buy_in' | 'rebuy' | 'addon'
          amount: number
          logged_at: string
        }
        Insert: Omit<Database['public']['Tables']['buyin_log']['Row'], 'id' | 'logged_at'>
        Update: Partial<Database['public']['Tables']['buyin_log']['Insert']>
      }
      saved_structures: {
        Row: {
          id: string
          host_id: string
          name: string
          structure: Json
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['saved_structures']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['saved_structures']['Insert']>
      }
    }
  }
}

// Convenience types
export type Event = Database['public']['Tables']['events']['Row']
export type GameStructure = Database['public']['Tables']['game_structure']['Row']
export type Table = Database['public']['Tables']['tables']['Row']
export type Seat = Database['public']['Tables']['seats']['Row']
export type Invitee = Database['public']['Tables']['invitees']['Row']
export type Waitlist = Database['public']['Tables']['waitlist']['Row']
export type BuyinLog = Database['public']['Tables']['buyin_log']['Row']
export type SavedStructure = Database['public']['Tables']['saved_structures']['Row']

export interface TableWithSeats extends Table {
  seats: Seat[]
}

export interface EventWithDetails extends Event {
  game_structure: GameStructure | null
  tables: TableWithSeats[]
  invitees: Invitee[]
}
