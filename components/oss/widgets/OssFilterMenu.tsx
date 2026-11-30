"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

export default function OssFilterMenu({
  children,
  className,
  panelClassName,
}: {
  children: (controls: { close: () => void }) => ReactNode;
  className?: string;
  panelClassName?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className={cn("btn btn-line", isOpen && "border-fg")}
      >
        <SlidersHorizontal className="h-4 w-4" />
        Sort
      </button>

      {isOpen && (
        <div
          className={cn(
            "absolute right-0 top-full z-20 mt-2 min-w-40 rounded-xs border border-fg bg-page p-2",
            panelClassName,
          )}
        >
          {children({ close: () => setIsOpen(false) })}
        </div>
      )}
    </div>
  );
}
