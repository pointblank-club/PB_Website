"use client";

import { useState, useRef } from "react";
import dynamic from "next/dynamic";
import EventsSection, {
  type EventItemWithId,
} from "@/components/events/EventsSection";
import { useAuthStore } from "@/lib/store/auth";
import type { EventsAdminDialogsHandle } from "./EventsAdminDialogs";

const EventsAdminDialogs = dynamic(() => import("./EventsAdminDialogs"));

export interface Event {
  _id: string;
  id: string;
  eventName: string;
  description: string;
  eventDate: string;
  lastDateOfRegistration: string;
  imageURL: string;
  registrationLink: string;
}

function toEventItem(event: Event): EventItemWithId {
  return {
    _id: event._id,
    title: event.eventName,
    description: event.description,
    image: event.imageURL,
    date: event.eventDate,
    location: "Bangalore, Karnataka",
    registrationLink: event.registrationLink,
  };
}

function isUpcoming(event: Event): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(event.eventDate) >= today;
}

export default function Events(props: { events: Event[] }) {
  const [events, setEvents] = useState<Event[]>(props.events || []);
  const { authenticated } = useAuthStore();
  const adminDialogsRef = useRef<EventsAdminDialogsHandle>(null);

  const upcoming = events
    .filter(isUpcoming)
    .sort(
      (a, b) =>
        new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime(),
    )
    .map(toEventItem);
  const past = events
    .filter((e) => !isUpcoming(e))
    .sort(
      (a, b) =>
        new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime(),
    )
    .map(toEventItem);

  return (
    <>
      {authenticated && (
        <div className="wrap pt-8">
          <button onClick={() => adminDialogsRef.current?.openAdd()} className="btn btn-solid">
            + Add Event
          </button>
        </div>
      )}

      <>
        {upcoming.length > 0 && (
          <EventsSection
            title="Upcoming Events"
            events={upcoming}
            isAdmin={authenticated}
            onEdit={(item) => adminDialogsRef.current?.openEdit(item)}
            onDelete={(item) => adminDialogsRef.current?.openDelete(item)}
          />
        )}
        {past.length > 0 && (
          <EventsSection
            title="Past Events"
            events={past}
            isAdmin={authenticated}
            onEdit={(item) => adminDialogsRef.current?.openEdit(item)}
            onDelete={(item) => adminDialogsRef.current?.openDelete(item)}
          />
        )}

        {past.length == 0 && upcoming.length == 0 && (
          <p className="wrap py-16 text-fg-muted">No Upcoming Events</p>
        )}
      </>

      {authenticated && (
        <EventsAdminDialogs ref={adminDialogsRef} events={events} setEvents={setEvents} />
      )}
    </>
  );
}
