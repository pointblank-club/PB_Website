"use client";

import { useState } from "react";
import type LoreType from "@/types/lore/loreType";
import ImageGallery from "@/components/ui/ImageGallery";

type LoreCardProps = LoreType & {
  /** Puts the gallery on the right on wide screens, so rows alternate. */
  flip?: boolean;
  priority?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
};

export default function LoreCard({
  id,
  title,
  date,
  location,
  preview,
  images,
  story,
  flip = false,
  priority = false,
  onEdit,
  onDelete,
}: LoreCardProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <article
      data-lore-id={id ?? undefined}
      className={`grid items-center gap-6 md:gap-14 ${flip ? "md:grid-cols-[5fr_7fr]" : "md:grid-cols-[7fr_5fr]"}`}
    >
      <div className={flip ? "md:order-1" : ""}>
        <ImageGallery images={images} alt={location} priority={priority} />
      </div>

      <div>
        <h2 className="text-[26px] leading-[1.1] font-medium tracking-[-0.04em] md:text-[32px]">
          {title}
        </h2>
        <p className="mt-2 text-sm text-fg-muted">
          {new Date(date).toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
          })}
          , {location}
        </p>
        <p className="mt-4 text-fg-body">{preview}</p>

        {expanded && (
          <div className="mt-4 space-y-3 border-l-2 border-pbgreen pl-4 text-fg-body">
            {story.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <button
            className="btn btn-line"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
          >
            {expanded ? "Read Less" : "Read More"}
          </button>
          {onEdit && (
            <button
              onClick={onEdit}
              className="cursor-pointer underline underline-offset-4"
            >
              Edit
            </button>
          )}
          {onDelete && (
            <button
              onClick={onDelete}
              className="cursor-pointer text-danger underline underline-offset-4"
            >
              Delete
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
