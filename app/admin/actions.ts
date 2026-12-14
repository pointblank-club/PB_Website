"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_HINT_COOKIE, SESSION_COOKIE } from "@/lib/server/session";

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
  cookieStore.delete(ADMIN_HINT_COOKIE);
  redirect("/admin");
}
