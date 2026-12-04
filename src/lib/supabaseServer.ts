import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase client. Uses the SERVICE ROLE key; NEVER expose to client.
 * Required env (server): SUPABASE_SERVICE_ROLE_KEY (+ SUPABASE_URL/NEXT_PUBLIC_SUPABASE_URL).
 */
let cached: SupabaseClient | null = null;

export function getServerSupabase(): SupabaseClient | null {
  const url =
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    "https://ywzpfhxrtqfagvpxfpfj.supabase.co";
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRole) return null; // refuse to serve sanitized JSON without a server key
  if (!cached) cached = createClient(url, serviceRole, { auth: { persistSession: false } });
  return cached;
}
