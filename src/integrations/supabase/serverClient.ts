// Server-side Supabase client for edge functions and server processes
import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE || process.env.VITE_SUPABASE_SERVICE_ROLE;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE) {
  // It's okay to throw here for server-only code — deployment must set these.
  console.warn('Warning: Server Supabase client requires SUPABASE_URL and SUPABASE_SERVICE_ROLE env vars.');
}

export const supabaseAdmin = createClient<Database>(
  SUPABASE_URL || '',
  SUPABASE_SERVICE_ROLE || '',
  { auth: { persistSession: false } },
);
