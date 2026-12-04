import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "server_misconfigured" }, { status: 503 });
  }

  let body: any;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "bad_request" }, { status: 400 }); }

  const slug = typeof body?.slug === "string" ? body.slug.slice(0, 200) : null;
  const workflowId = typeof body?.workflowId === "string" ? body.workflowId.slice(0, 200) : null;
  const name = typeof body?.name === "string" ? body.name.slice(0, 200) : null;
  const email = typeof body?.email === "string" ? body.email.slice(0, 320) : null;
  const company = typeof body?.company === "string" ? body.company.slice(0, 200) : null;
  const reason = typeof body?.reason === "string" ? body.reason.slice(0, 2000) : null;

  if (!email || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "email_invalide" }, { status: 400 });
  }
  if (!slug && !workflowId) {
    return NextResponse.json({ error: "workflow_requis" }, { status: 400 });
  }

  // Optional: attach verified user if a token is provided.
  let requestedBy: string | null = null;
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (token) {
    const { data } = await supabase.auth.getUser(token);
    requestedBy = data?.user?.id ?? null;
  }

  const { error } = await supabase.from("json_access_requests").insert({
    slug,
    workflow_id: workflowId,
    name,
    email,
    company,
    reason,
    requested_by: requestedBy,
    status: "pending",
  });
  if (error) return NextResponse.json({ error: "insert_failed" }, { status: 500 });

  // No JSON returned. No secrets. Approval is separate & admin-controlled.
  return NextResponse.json(
    { ok: true, message: "Demande enregistrée. Un administrateur doit l'approuver avant accès au JSON." },
    { status: 201 }
  );
}
