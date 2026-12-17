"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/lib/store/auth";
import posthog from "posthog-js";

// Only admins ask the server; other visitors make no request.
export default function AuthInitializer() {
  const setAuth = useAuthStore((s) => s.setAuth);

  useEffect(() => {
    const flagged = document.cookie.split("; ").includes("pb_admin=1");
    if (!flagged && !location.pathname.startsWith("/admin")) return;

    let cancelled = false;
    fetch("/api/auth/session")
      .then((res) => res.json())
      .then(
        (session: {
          authenticated: boolean;
          email?: string;
          name?: string;
        }) => {
          if (cancelled) return;
          if (session.authenticated && session.email) {
            setAuth(true, session.email, session.name ?? null);
            posthog.identify(session.email, {
              email: session.email,
              name: session.name,
            });
          } else if (flagged) {
            document.cookie = "pb_admin=; Max-Age=0; path=/";
          }
        },
      )
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [setAuth]);

  return null;
}
