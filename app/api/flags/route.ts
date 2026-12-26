import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/server/session";
import { getFlagStates, isFlagKey, setFlag } from "@/lib/server/flags";
import { createLog } from "@/lib/server/logs";

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (admin instanceof NextResponse) return admin;

  return NextResponse.json({ success: true, flags: await getFlagStates() });
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin(request);
  if (admin instanceof NextResponse) return admin;

  let body: { key?: unknown; enabled?: unknown; endsAt?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ success: false, error: "Invalid JSON body" }, { status: 400 });
  }

  if (!isFlagKey(body.key)) {
    return NextResponse.json({ success: false, error: "Unknown flag key" }, { status: 400 });
  }
  if (typeof body.enabled !== "boolean") {
    return NextResponse.json({ success: false, error: "enabled must be a boolean" }, { status: 400 });
  }

  let endsAt: Date | null | undefined;
  if (body.endsAt === null) {
    endsAt = null;
  } else if (typeof body.endsAt === "string" && body.endsAt) {
    const parsed = new Date(body.endsAt);
    if (Number.isNaN(parsed.getTime())) {
      return NextResponse.json({ success: false, error: "endsAt must be a valid date" }, { status: 400 });
    }
    endsAt = parsed;
  } else if (body.endsAt !== undefined) {
    return NextResponse.json({ success: false, error: "endsAt must be a date string or null" }, { status: 400 });
  }

  const flag = await setFlag(body.key, { enabled: body.enabled, endsAt }, admin.email);

  await createLog({
    module: "flags",
    email: admin.email,
    action: "UPDATE",
    title: `${body.key} turned ${flag.enabled ? "on" : "off"}`,
  });

  return NextResponse.json({ success: true, flag });
}