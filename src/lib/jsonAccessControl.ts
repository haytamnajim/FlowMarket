import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-side JSON access control. Approval is checked in the DB; never trust
 * client-side state. `json_access` row must have status 'approved'.
 */
export async function hasJsonAccess(
  supabase: SupabaseClient,
  userId: string,
  slug: string
): Promise<boolean> {
  // Approval can be per workflow (slug) or global ('*').
  const { data, error } = await supabase
    .from("json_access")
    .select("slug,status")
    .eq("user_id", userId)
    .eq("status", "approved")
    .or(`slug.eq.${slug},slug.eq.*`);
  if (error) return false;
  return Array.isArray(data) && data.length > 0;
}
