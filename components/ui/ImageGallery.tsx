"use client";

import { useState } from "react";
import Image from "next/image";
import cloudinaryLoader from "@/components/ui/cloudinaryLoader";
import { ChevronLeft, ChevronRight } from "lucide-react";

const arrow =
  "absolute top-1/2 z-10 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xs bg-ink/70 text-white hover:bg-ink";

export default function ImageGallery({
  images,
  alt,
  priority = false,
}: {
  images: string[];
  alt: string;
  priority?: boolean;
}) {
  const [current, setCurrent] = useState(0);
  const active = images.length > 0 ? current % images.length : 0;
  const step = (by: number) =>
    setCurrent((curr) => (curr + by + images.length) % images.length);

  return (
    <div className="relative aspect-3/2 overflow-hidden rounded-xs bg-page-sunk">
      {/* Only the photo on screen is rendered, so a gallery costs one download until someone steps through it. */}
      {images.length > 0 && (
        <Image
          key={images[active]}
          loader={cloudinaryLoader}
          src={images[active]}
          alt={`${alt} ${active + 1}`}
          fill
          sizes="(max-width: 768px) 100vw, 680px"
          className="object-cover"
          priority={priority && active === 0}
          draggable={false}
        />
      )}

      {images.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous image"
            className={`${arrow} left-2`}
            onClick={() => step(-1)}
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next image"
            className={`${arrow} right-2`}
            onClick={() => step(1)}
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
          <p className="absolute bottom-2 right-2 z-10 rounded-xs bg-ink/70 px-2 py-0.5 text-xs tabular-nums text-white">
            {active + 1} / {images.length}
          </p>
        </>
      )}
    </div>
  );
}
