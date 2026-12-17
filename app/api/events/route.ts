import { NextResponse } from "next/server";
import {
  getAllEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
} from "@/lib/server/events";
import { createLog } from "@/lib/server/logs";
import type { Events } from "@/lib/db/models/events";
import { requireAdmin } from "@/lib/server/session";
import { refreshPageData } from "@/lib/server/pageData";
import connectDB from "@/lib/db/connection";

/*
 * GET /api/events
 *   searchParams: { id?: string }
 */
export async function GET(request: Request) {
  await connectDB();
  const { searchParams } = new URL(request.url);

  if (searchParams.has("id")) {
    const id = searchParams.get("id")!;
    const event = await getEventById(id);
    if (!event)
      return NextResponse.json(
        { success: false, error: "Event not found" },
        { status: 404 },
      );
    return NextResponse.json({ success: true, event });
  }

  const events = await getAllEvents();
  return NextResponse.json({ success: true, events });
}

/*
 * POST /api/events
 *   Auth: admin session cookie
 *   Body { Events }
 */
export async function POST(request: Request) {
  const admin = await requireAdmin(request);
  if (admin instanceof NextResponse) return admin;
  await connectDB();

  const body = await request.json();

  const {
    eventName,
    description,
    eventDate,
    lastDateOfRegistration,
    imageURL,
    registrationLink,
  }: Events = body;

  if (
    !eventName ||
    !description ||
    !eventDate ||
    !lastDateOfRegistration ||
    !imageURL ||
    !registrationLink
  )
    return NextResponse.json(
      { success: false, error: "Missing required fields" },
      { status: 400 },
    );

  const newEvent = await createEvent({ ...body });

  await createLog({
    action: "CREATE",
    module: "events",
    email: admin.email,
    title: `Created event ${eventName}`,
  });

  refreshPageData("events");
  return NextResponse.json({ success: true, event: newEvent });
}

/*
 * PUT /api/events
 *   Auth: admin session cookie
 *   Body { Events }
 */
export async function PUT(request: Request) {
  const admin = await requireAdmin(request);
  if (admin instanceof NextResponse) return admin;
  await connectDB();

  const body = await request.json();
  const {
    _id,
    eventName,
    description,
    eventDate,
    lastDateOfRegistration,
    imageURL,
    registrationLink,
  }: Events & { _id: string } = body;

  if (!_id)
    return NextResponse.json(
      { success: false, error: "Missing required field: _id" },
      { status: 400 },
    );

  if (
    !eventName ||
    !description ||
    !eventDate ||
    !lastDateOfRegistration ||
    !imageURL ||
    !registrationLink
  )
    return NextResponse.json(
      { success: false, error: "Missing required fields" },
      { status: 400 },
    );

  const existing = await getEventById(_id);
  if (!existing)
    return NextResponse.json(
      { success: false, error: "Event not found" },
      { status: 404 },
    );

  const updatedEvent = await updateEvent({ ...body });

  await createLog({
    action: "UPDATE",
    module: "events",
    email: admin.email,
    title: `Updated event ${eventName}`,
  });

  refreshPageData("events");
  return NextResponse.json({ success: true, event: updatedEvent });
}

/*
 * DELETE /api/events
 *   Auth: admin session cookie
 *   searchParams: { id: string }
 */
export async function DELETE(request: Request) {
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

  const existing = await getEventById(id);
  if (!existing)
    return NextResponse.json(
      { success: false, error: "Event not found" },
      { status: 404 },
    );

  const deleted = await deleteEvent(id);
  if (!deleted)
    return NextResponse.json(
      { success: false, error: "Failed to delete event" },
      { status: 500 },
    );

  await createLog({
    action: "DELETE",
    module: "events",
    email: admin.email,
    title: `Deleted event ${existing.eventName}`,
  });

  refreshPageData("events");
  return NextResponse.json({ success: true });
}
