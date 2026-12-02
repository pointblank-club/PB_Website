"use client";
import Image from "next/image";
import cloudinaryLoader from "@/components/ui/cloudinaryLoader";
import { useState } from "react";

export default function EventCard({
  title,
  description,
  image,
  date,
  location,
  registrationLink,
  isAdmin,
  onEdit,
  onDelete,
}: {
  title: string;
  description: string;
  image?: string;
  date: string;
  location?: string;
  registrationLink?: string;
  isAdmin?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const [timeNow] = useState(() => Date.now());
  const [expanded, setExpanded] = useState(false);
  const isPast = Date.parse(date) <= timeNow;
  const dateLabel = date
    ? new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : "TBA";

  return (
    <article>
      <div className="relative aspect-4/3 overflow-hidden rounded-xs bg-page-sunk">
        {image && (
          <Image
            loader={cloudinaryLoader}
            src={image}
            alt={title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="select-none object-cover"
            draggable={false}
            loading="lazy"
          />
        )}
      </div>

      <h3 className="title-item mt-4">{title}</h3>
      <p className="mt-1 text-sm text-fg-muted">
        {dateLabel}
        {location ? `, ${location}` : ""}
      </p>
      <p
        className={`mt-2.5 text-[15px] text-fg-body ${expanded ? "" : "line-clamp-3"}`}
      >
        {description}
      </p>

      <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <button
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          className="cursor-pointer underline decoration-rule underline-offset-4 hover:decoration-fg"
        >
          {expanded ? "Show less" : "Read more"}
        </button>
        {!isPast && registrationLink && (
          <a
            href={registrationLink}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium underline decoration-pbgreen decoration-2 underline-offset-4"
          >
            Register
          </a>
        )}
        {isAdmin && (
          <>
            <button onClick={onEdit} className="cursor-pointer underline underline-offset-4">
              Edit
            </button>
            <button
              onClick={onDelete}
              className="cursor-pointer text-danger underline underline-offset-4"
            >
              Delete
            </button>
          </>
        )}
      </div>
    </article>
  );
}
