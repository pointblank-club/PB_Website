import { NextResponse } from "next/server";
import { ADMIN_HINT_COOKIE, getSessionUser } from "@/lib/server/session";

/*
 * GET /api/auth/session
 */
export async function GET(request: Request) {
  const user = await getSessionUser(request);
  const response = NextResponse.json(
    user
      ? { authenticated: true, email: user.email, name: user.name }
      : { authenticated: false },
    { headers: { "Cache-Control": "no-store" } },
  );
  // Sessions from before the flag existed get it on their next /admin visit.
  if (
    user &&
    !request.headers.get("cookie")?.includes(`${ADMIN_HINT_COOKIE}=1`)
  ) {
    response.cookies.set(ADMIN_HINT_COOKIE, "1", {
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24,
      path: "/",
    });
  }
  return response;
}
