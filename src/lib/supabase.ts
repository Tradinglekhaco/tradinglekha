import { createClient } from "@supabase/supabase-js";

// Supabase project URL derived from the Supabase Postgres instance
const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://hvbpgwmzbxnykiammevf.supabase.co";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export const isSupabaseConfigured = Boolean(supabaseAnonKey && supabaseAnonKey.trim().length > 0);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
