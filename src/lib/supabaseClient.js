import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://ymibffluweqqvqxbhcdw.supabase.co'
const supabasePublishableKey = 'sb_publishable_H-HUYFEUYxaq06Zm2zIytg_AKgQttIM'

if (!supabaseUrl || !supabasePublishableKey) {
  console.error('Variables VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY manquantes.')
}

export const supabase = createClient(supabaseUrl, supabasePublishableKey)
