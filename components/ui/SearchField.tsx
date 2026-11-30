"use client";

import { Search } from "lucide-react";

export default function SearchField({
  value,
  onChange,
  placeholder = "Search",
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <label
      className={`flex items-center gap-2 border-b border-rule py-2 focus-within:border-fg ${className}`}
    >
      <Search className="size-4 shrink-0 text-fg-muted" aria-hidden />
      <span className="sr-only">{placeholder}</span>
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent text-[15px] outline-none placeholder:text-fg-muted"
      />
    </label>
  );
}
