"use client";

import { useState, type ReactNode } from "react";
import SearchField from "@/components/ui/SearchField";
import OssFilterMenu from "@/components/oss/widgets/OssFilterMenu";

const PAGE_SIZE = 20;

/** Shared frame for the Organizations and Contributors tabs: search, sort and paging. */
export default function OssListPanel<T>({
  searchPlaceholder,
  emptyMessage,
  items,
  searchQuery,
  onSearchQueryChange,
  filters,
  renderItem,
}: {
  searchPlaceholder: string;
  emptyMessage: string;
  items: T[];
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  filters: (controls: { close: () => void }) => ReactNode;
  renderItem: (item: T) => ReactNode;
}) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [prevItems, setPrevItems] = useState(items);

  if (items !== prevItems) {
    setPrevItems(items);
    setVisibleCount(PAGE_SIZE);
  }

  return (
    <div>
      <div className="mb-6 flex items-start justify-between gap-4">
        <SearchField
          value={searchQuery}
          onChange={onSearchQueryChange}
          placeholder={searchPlaceholder}
          className="flex-1 md:max-w-72"
        />
        <OssFilterMenu>{filters}</OssFilterMenu>
      </div>

      {items.length === 0 ? (
        <p className="border-t border-rule py-10 text-fg-muted">
          {emptyMessage}
        </p>
      ) : (
        <>
          <ol
            aria-label="Ranked by merged pull requests"
            className="border-b border-rule"
          >
            {items.slice(0, visibleCount).map(renderItem)}
          </ol>

          {visibleCount < items.length && (
            <button
              type="button"
              onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
              className="mt-8 btn btn-line"
            >
              View More
            </button>
          )}
        </>
      )}
    </div>
  );
}
