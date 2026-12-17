import { NextResponse } from "next/server";
import type { LogModule } from "@/lib/server/logs";
import { getLogs } from "@/lib/server/logs";
import { requireAdmin } from "@/lib/server/session";
import connectDB from "@/lib/db/connection";

/*
 * GET /api/logs
 *   searchParams: { module?: string }
 *   Auth: admin session cookie
 */
export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (admin instanceof NextResponse) return admin;
  await connectDB();
  const { searchParams } = new URL(request.url);

  const logModule = (searchParams.get("module") as LogModule) || null;
  const logs = await getLogs(logModule);

  return NextResponse.json({ success: true, logs });
}
