import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { retagAllContributions } from "@/lib/server/contributionsV2";

export async function POST(req: NextRequest) {
  const key = req.nextUrl.searchParams.get("key");
  if (!key || key !== process.env.SCRAPE_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await retagAllContributions();
    return NextResponse.json({ message: "Retag complete", ...result });
  } catch {
    return NextResponse.json({ error: "Failed to retag" }, { status: 500 });
  }
}
