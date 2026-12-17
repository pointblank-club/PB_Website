import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/server/session";
import { refreshPageData } from "@/lib/server/pageData";
import type LoreType from "@/types/lore/loreType";
import {
  deleteLore,
  getAllLores,
  getLoreById,
  updateLore,
  uploadLore,
} from "@/lib/server/lore";
import connectDB from "@/lib/db/connection";

/*
 * GET /api/lore
 */
export async function GET() {
  await connectDB();
  const data = await getAllLores();
  return NextResponse.json(data, { status: 200 });
}

/*
 * POST /api/lore
 */
export async function POST(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (admin instanceof NextResponse) return admin;
  await connectDB();

  const body = await request.json();
  const { title, date, location, preview, story, images }: Partial<LoreType> =
    body;

  if (
    !title ||
    !date ||
    !location ||
    !preview ||
    !story?.length ||
    !images?.length
  ) {
    return NextResponse.json(
      { success: false, error: "Missing required fields" },
      { status: 400 },
    );
  }

  const newLore = await uploadLore({
    title,
    date,
    location,
    preview,
    story,
    images,
  });
  if (!newLore) return NextResponse.json({ success: false }, { status: 500 });

  console.log(`[lore] created by ${admin.email}: ${title}`);
  refreshPageData("lore");
  return NextResponse.json({ success: true, lore: newLore }, { status: 201 });
}

/*
 * PUT /api/lore
 */
export async function PUT(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (admin instanceof NextResponse) return admin;
  await connectDB();

  const body = await request.json();
  const {
    _id,
    title,
    date,
    location,
    preview,
    story,
    images,
  }: Partial<LoreType> = body;

  if (
    !_id ||
    !title ||
    !date ||
    !location ||
    !preview ||
    !story?.length ||
    !images?.length
  ) {
    return NextResponse.json(
      { success: false, error: "Missing required fields" },
      { status: 400 },
    );
  }

  const existing = await getLoreById(_id);
  if (!existing)
    return NextResponse.json(
      { success: false, error: "Lore not found" },
      { status: 404 },
    );

  const updatedLore = await updateLore({
    _id,
    title,
    date,
    location,
    preview,
    story,
    images,
  });
  if (!updatedLore)
    return NextResponse.json({ success: false }, { status: 500 });

  console.log(`[lore] updated by ${admin.email}: ${title}`);
  refreshPageData("lore");
  return NextResponse.json({ success: true, lore: updatedLore });
}

/*
 * DELETE /api/lore
 */
export async function DELETE(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (admin instanceof NextResponse) return admin;
  await connectDB();

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id)
    return NextResponse.json(
      { success: false, error: "Missing required query param: id" },
      { status: 400 },
    );

  const existing = await getLoreById(id);
  if (!existing)
    return NextResponse.json(
      { success: false, error: "Lore not found" },
      { status: 404 },
    );

  const deleted = await deleteLore(id);
  if (!deleted)
    return NextResponse.json(
      { success: false, error: "Failed to delete lore" },
      { status: 500 },
    );

  console.log(`[lore] deleted by ${admin.email}: ${id}`);
  refreshPageData("lore");
  return NextResponse.json({ success: true });
}
