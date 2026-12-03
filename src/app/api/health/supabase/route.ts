import { NextResponse } from "next/server";
import {
  getSupabasePublicKey,
  getSupabaseServerClient,
  getSupabaseUrl,
} from "@/lib/supabase/client";

export async function GET() {
  const url = getSupabaseUrl();
  const publicKey = getSupabasePublicKey();
  const hasUrl = Boolean(url);
  const hasPublicKey = Boolean(publicKey);
  const hasServiceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  const hasPostgresUrl = Boolean(process.env.POSTGRES_URL || process.env.DATABASE_URL);

  if (!hasUrl || !hasPublicKey) {
    return NextResponse.json({
      connected: false,
      mode: "local_sqlite_fallback",
      env: {
        NEXT_PUBLIC_SUPABASE_URL: hasUrl,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_OR_ANON_KEY: hasPublicKey,
        SUPABASE_SERVICE_ROLE_KEY: hasServiceRole,
        POSTGRES_URL: hasPostgresUrl,
      },
      message:
        "Supabase environment variables are not set on this deployment yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY) in Vercel Project Settings -> Environment Variables, then Redeploy.",
    });
  }

  try {
    const supabase = getSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ connected: false, error: "Could not initialize Supabase client" }, { status: 500 });
    }

    const { error: orgErr } = await supabase.from("organizations").select("id").limit(1);
    const rlsProtected = orgErr?.code === "42501";
    const migrationsApplied = !orgErr || rlsProtected;

    return NextResponse.json({
      connected: true,
      migrationsApplied,
      rlsProtected,
      projectHost: url ? new URL(url).host : null,
      keyFormat: publicKey?.startsWith("sb_publishable_") ? "sb_publishable" : "jwt_anon",
      mode: migrationsApplied ? "supabase_ready" : "supabase_connected_pending_migrations",
      env: {
        NEXT_PUBLIC_SUPABASE_URL: hasUrl,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_OR_ANON_KEY: hasPublicKey,
        SUPABASE_SERVICE_ROLE_KEY: hasServiceRole,
        POSTGRES_URL: hasPostgresUrl,
      },
      migrationHint: rlsProtected
        ? "Supabase connected, schema tables exist, and Zero-Trust RLS is actively blocking anonymous reads (42501)."
        : migrationsApplied
        ? "Supabase connected and schema tables verified."
        : `Supabase reachable (${orgErr?.message}). Run supabase/migrations/001 through 005 in Supabase SQL Editor.`,
    });
  } catch (err) {
    return NextResponse.json(
      {
        connected: false,
        error: err instanceof Error ? err.message : "Supabase connectivity check failed",
      },
      { status: 500 }
    );
  }
}
