import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { workflows, type Workflow } from "@/data/workflows";
import { getServerSupabase } from "@/lib/supabaseServer";
import { hasJsonAccess } from "@/lib/jsonAccessControl";

export const dynamic = "force-dynamic";

const SAFE_DIR = path.join(process.cwd(), "private", "safe-n8n-json");

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json(
      { error: "server_misconfigured", message: "SUPABASE_SERVICE_ROLE_KEY manquant" },
      { status: 503 }
    );
  }

  // Require a verified Supabase Auth user.
  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const userId = userData.user.id;

  // Resolve workflow by slug or id.
  const wf: Workflow | undefined = workflows.find((w) => w.slug === slug || w.id === slug);
  if (!wf) return NextResponse.json({ error: "not_found" }, { status: 404 });

  // Server-side approval check. 403 if access not requested/approved.
  const approved = await hasJsonAccess(supabase, userId, wf.slug);
  if (!approved) {
    return NextResponse.json(
      { error: "forbidden", message: "Accès non approuvé. Demandez l'accès d'abord.", requestPath: `/json-access?slug=${encodeURIComponent(wf.slug)}` },
      { status: 403 }
    );
  }

  // Serve SANITIZED JSON only. NEVER read/serve private/n8n-json raw.
  const safeFile = path.join(SAFE_DIR, `${wf.slug}.json`);
  let safeJson: unknown;
  try {
    const content = await fs.readFile(safeFile, "utf8");
    safeJson = JSON.parse(content);
  } catch {
    return NextResponse.json({ error: "safe_json_unavailable" }, { status: 404 });
  }

  return NextResponse.json(safeJson, {
    status: 200,
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}
