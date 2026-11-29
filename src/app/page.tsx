"use client";

import React, { useEffect, useState } from "react";
import { LoginScreen } from "@/components/LoginScreen";
import { AppShell } from "@/components/AppShell";
import type { SessionUser } from "@/components/types";

export default function HomePage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [checking, setChecking] = useState(true);

  const checkSession = async () => {
    setChecking(true);
    try {
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const json = await res.json();
        setUser(json.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    checkSession();
  }, []);

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B1220] text-[#38BDF8] text-sm">
        SUB ZERO X OS — Initializing...
      </div>
    );
  }

  if (!user) {
    return <LoginScreen onSuccess={checkSession} />;
  }

  return <AppShell user={user} onLogout={() => setUser(null)} />;
}
