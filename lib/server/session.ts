import "server-only";

import { NextResponse } from "next/server";
import { verifyToken, type JwtPayload } from "@/lib/server/auth";
import { SITE_URL } from "@/lib/seo/constants";

export const SESSION_COOKIE = "session";
// Readable by page scripts so they know to ask who is signed in; it grants nothing.
export const ADMIN_HINT_COOKIE = "pb_admin";

function readCookie(request: Request, name: string): string | null {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return decodeURIComponent(value.join("="));
  }
  return null;
}

export async function getSessionUser(
  request: Request,
): Promise<JwtPayload | null> {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return null;
  const user = await verifyToken(token);
  return user?.email ? user : null;
}

// SameSite=Lax still lets our own subdomains send the cookie; the Origin check refuses them.
function fromThisSite(request: Request): boolean {
  if (request.method === "GET" || request.method === "HEAD") return true;
  const origin = request.headers.get("origin");
  if (!origin) return true;
  let host: string;
  try {
    host = new URL(origin).host;
  } catch {
    return false;
  }
  const allowed = [
    new URL(SITE_URL).host,
    process.env.NEXT_PUBLIC_DOMAIN?.replace(/^https?:\/\//, "").replace(
      /\/+$/,
      "",
    ),
    request.headers.get("x-forwarded-host"),
    request.headers.get("host"),
  ];
  return allowed.includes(host);
}

export async function requireAdmin(
  request: Request,
): Promise<JwtPayload | NextResponse> {
  if (!fromThisSite(request)) {
    return NextResponse.json(
      { success: false, error: "Forbidden" },
      { status: 403 },
    );
  }
  const user = await getSessionUser(request);
  if (!user) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 },
    );
  }
  return user;
}
