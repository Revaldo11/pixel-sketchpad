import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/** Read before createClient, which consumes the token and clears the hash. */
export const fromEmailLink = location.hash.includes('access_token=');

/** Null when Supabase is not configured, so the editor still runs without it. */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;
