import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/client";

export async function GET() {
  const hasUrl = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const hasAnonKey = Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const hasServiceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  const hasPostgresUrl = Boolean(process.env.POSTGRES_URL || process.env.DATABASE_URL);

  if (!hasUrl || !hasAnonKey) {
    return NextResponse.json({
      connected: false,
      mode: "local_sqlite_fallback",
      env: {
        NEXT_PUBLIC_SUPABASE_URL: hasUrl,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: hasAnonKey,
        SUPABASE_SERVICE_ROLE_KEY: hasServiceRole,
        POSTGRES_URL: hasPostgresUrl,
      },
      message:
        "Supabase environment variables are not set on this deployment yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in Vercel Project Settings -> Environment Variables.",
    });
  }

  try {
    const supabase = getSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ connected: false, error: "Could not initialize Supabase client" }, { status: 500 });
    }

    const { error: orgErr } = await supabase.from("organizations").select("id").limit(1);
    const migrationsApplied = !orgErr;

    return NextResponse.json({
      connected: true,
      migrationsApplied,
      mode: migrationsApplied ? "supabase_ready" : "supabase_connected_pending_migrations",
      env: {
        NEXT_PUBLIC_SUPABASE_URL: hasUrl,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: hasAnonKey,
        SUPABASE_SERVICE_ROLE_KEY: hasServiceRole,
        POSTGRES_URL: hasPostgresUrl,
      },
      migrationHint: migrationsApplied
        ? "Supabase connected and schema tables verified."
        : `Supabase reachable, but schema tables not found yet (${orgErr.message}). Run supabase/migrations/001 through 005 in Supabase SQL Editor.`,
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
