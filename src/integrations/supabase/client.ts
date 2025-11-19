import { createClient } from '@supabase/supabase-js'
import type { Database } from './types'

// Correct & SAFE environment vars
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

// DO NOT pass functions.url (it injects apikey)
export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    storage: localStorage
  }
})

// Edge functions always use this
export const functionsUrl = `${SUPABASE_URL}/functions/v1`
