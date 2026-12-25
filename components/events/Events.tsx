"use client";

import { useState, useRef } from "react";
import dynamic from "next/dynamic";
import EventsSection, {
  type EventItemWithId,
} from "@/components/events/EventsSection";
import { useAuthStore } from "@/lib/store/auth";

const EventsAdminDialogs = dynamic(
  () => import("@/components/events/EventsAdminDialogs"),
  { ssr: false }
);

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

type EventForm = Omit<Event, "_id">;

const blankForm: EventForm = {
  id: "",
  eventName: "",
  description: "",
  eventDate: "",
  lastDateOfRegistration: "",
  imageURL: "",
  registrationLink: "",
};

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

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export default function Events(props: { events: Event[] }) {
  const [events, setEvents] = useState<Event[]>(props.events || []);
  const { authenticated } = useAuthStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editEvent, setEditEvent] = useState<Event | null>(null);
  const [form, setForm] = useState<EventForm>(blankForm);
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Event | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openAdd = () => {
    setEditEvent(null);
    setForm(blankForm);
    setUploadError(null);
    setModalOpen(true);
  };

  const openEdit = (item: EventItemWithId) => {
    const event = events.find((e) => e._id === item._id);
    if (!event) return;
    setEditEvent(event);
    setForm({
      id: event.id,
      eventName: event.eventName,
      description: event.description,
      eventDate: event.eventDate,
      lastDateOfRegistration: event.lastDateOfRegistration,
      imageURL: event.imageURL,
      registrationLink: event.registrationLink,
    });
    setUploadError(null);
    setModalOpen(true);
  };

  const openDelete = (item: EventItemWithId) => {
    const event = events.find((e) => e._id === item._id);
    if (event) setDeleteTarget(event);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setUploading(true);

    const formData = new FormData();
    formData.append("module", "events");
    formData.append("file", file);

    try {
      const res = await fetch("/api/files", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (res.status === 201)
        setForm((prev) => ({ ...prev, imageURL: data.url }));
      else setUploadError(data.error ?? "Upload failed");
    } catch {
      setUploadError("Network error during upload");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const clearImage = () => {
    setForm((prev) => ({ ...prev, imageURL: "" }));
    setUploadError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload: EventForm = {
        ...form,
        id: form.id || slugify(form.eventName) + "-" + Date.now(),
      };

      if (editEvent) {
        const res = await fetch("/api/events", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ ...payload, _id: editEvent._id }),
        });
        const data = await res.json();
        if (data.success) {
          setEvents((prev) =>
            prev.map((e) => (e._id === editEvent._id ? data.event : e)),
          );
          setModalOpen(false);
        }
      } else {
        const res = await fetch("/api/events", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data.success) {
          setEvents((prev) => [...prev, data.event]);
          setModalOpen(false);
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/events?id=${deleteTarget._id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setEvents((prev) => prev.filter((e) => e._id !== deleteTarget._id));
        setDeleteTarget(null);
      }
    } finally {
      setDeleting(false);
    }
  };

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

  const isSaveDisabled =
    saving ||
    uploading ||
    !form.eventName ||
    !form.description ||
    !form.eventDate ||
    !form.lastDateOfRegistration ||
    !form.imageURL ||
    !form.registrationLink;

  return (
    <>
      {authenticated && (
        <div className="wrap pt-8">
          <button onClick={openAdd} className="btn btn-solid">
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
            onEdit={openEdit}
            onDelete={openDelete}
          />
        )}
        {past.length > 0 && (
          <EventsSection
            title="Past Events"
            events={past}
            isAdmin={authenticated}
            onEdit={openEdit}
            onDelete={openDelete}
          />
        )}

        {past.length == 0 && upcoming.length == 0 && (
          <p className="wrap py-16 text-fg-muted">No Upcoming Events</p>
        )}
      </>

      {authenticated && (
        <EventsAdminDialogs
          modalOpen={modalOpen}
          setModalOpen={setModalOpen}
          editEvent={editEvent}
          form={form}
          setForm={setForm}
          fileInputRef={fileInputRef}
          handleFileSelect={handleFileSelect}
          clearImage={clearImage}
          uploading={uploading}
          uploadError={uploadError}
          handleSave={handleSave}
          isSaveDisabled={isSaveDisabled}
          saving={saving}
          deleteTarget={deleteTarget}
          setDeleteTarget={setDeleteTarget}
          handleDelete={handleDelete}
          deleting={deleting}
        />
      )}
    </>
  );
}
