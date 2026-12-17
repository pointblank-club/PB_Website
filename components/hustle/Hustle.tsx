"use client";

import React from "react";
import PageHeader from "@/components/ui/PageHeader";
import SearchField from "@/components/ui/SearchField";
import TabBar from "@/components/ui/TabBar";
import type { Latest, Leaderboard } from "@/lib/db/models/hustle";

interface HustleProps {
  latest: Latest | null;
  leaderboard: Leaderboard | null;
}

type Tab = "leaderboard" | "latest";

const tabs = [
  { id: "leaderboard", label: "Overall Leaderboard" },
  { id: "latest", label: "Latest Contest" },
] as const;

export default function Hustle({ latest, leaderboard }: HustleProps) {
  const [tab, setTab] = React.useState<Tab>("leaderboard");
  const [searchTerm, setSearchTerm] = React.useState<string>("");
  const [currentPage, setCurrentPage] = React.useState<number>(1);

  const tableRef = React.useRef<HTMLDivElement>(null);

  const itemsPerPage = 20;

  const activeData =
    tab === "leaderboard"
      ? (leaderboard?.rankings ?? [])
      : (latest?.results ?? []);

  const filtered = activeData.filter((entry) =>
    entry.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginated = filtered.slice(startIndex, startIndex + itemsPerPage);

  function handleSearchChange(value: string) {
    setSearchTerm(value);
    setCurrentPage(1);
  }

  function handleTabChange(newTab: Tab) {
    setTab(newTab);
    setCurrentPage(1);
    setSearchTerm("");
  }

  function changePage(page: number) {
    setCurrentPage(page);
    tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function getVisiblePages() {
    if (totalPages <= 3) {
      const arr = [];
      for (let i = 1; i <= totalPages; i++) arr.push(i);
      return arr;
    }
    if (currentPage <= 2) return [1, 2, 3];
    if (currentPage >= totalPages - 1)
      return [totalPages - 2, totalPages - 1, totalPages];
    return [currentPage - 1, currentPage, currentPage + 1];
  }

  const visiblePages = getVisiblePages();

  const updatedAt =
    tab === "leaderboard" ? leaderboard?.updatedAt : latest?.updateTime;

  // Formatted in the browser only: the server's time zone and locale data differ
  // from the visitor's, and rendering it on both sides breaks hydration.
  const isClient = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const updatedAtStr =
    isClient && updatedAt
      ? new Date(updatedAt).toLocaleString("en-IN", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        })
      : null;

  const colsClass =
    "grid grid-cols-[56px_minmax(0,1fr)_72px] md:grid-cols-[120px_minmax(0,1fr)_120px]";
  const pageButton =
    "flex size-10 cursor-pointer items-center justify-center rounded-xs border border-rule text-[15px] font-medium tabular-nums transition-colors hover:border-fg";

  return (
    <>
      <PageHeader title="PB Hustle">
        Track latest results and overall rankings in real-time
      </PageHeader>

      <div className="wrap pt-8 pb-20 md:pt-12">
        <TabBar
          label="Results"
          tabs={tabs}
          active={tab}
          onChange={handleTabChange}
        />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
          <SearchField
            value={searchTerm}
            onChange={handleSearchChange}
            className="w-full sm:w-72"
          />
          {updatedAtStr && (
            <span className="text-sm text-fg-muted">
              Last updated: {updatedAtStr}
            </span>
          )}
        </div>

        <div
          ref={tableRef}
          role="table"
          aria-label="Results"
          className="mt-8 scroll-mt-24"
        >
          <div
            role="row"
            className={`${colsClass} border-b border-fg pb-3 text-sm text-fg-muted`}
          >
            <span role="columnheader">Rank</span>
            <span role="columnheader">User</span>
            <span role="columnheader" className="text-right">
              Score
            </span>
          </div>

          {paginated.length > 0 ? (
            paginated.map((entry) => (
              <div
                key={entry.rank}
                role="row"
                className={`${colsClass} items-center border-b border-rule py-3.5 tabular-nums`}
              >
                <span role="cell" className="text-fg-muted">
                  {entry.rank}
                </span>
                <span
                  role="cell"
                  className="truncate font-medium"
                  title={entry.name}
                >
                  {entry.name}
                </span>
                <span role="cell" className="text-right">
                  {entry.score}
                </span>
              </div>
            ))
          ) : (
            <p className="py-10 text-fg-muted">
              {tab === "leaderboard"
                ? "No members found."
                : "No results found."}
            </p>
          )}
        </div>

        <nav aria-label="Pages" className="mt-8 flex gap-2">
          <button
            onClick={() => changePage(currentPage - 1)}
            hidden={currentPage === 1}
            aria-label="Previous page"
            className={pageButton}
          >
            &lt;
          </button>

          {visiblePages.map((page) => (
            <button
              key={page}
              onClick={() => changePage(page)}
              aria-current={currentPage === page ? "page" : undefined}
              className={`${pageButton} aria-[current=page]:border-fg aria-[current=page]:bg-fg aria-[current=page]:text-ink`}
            >
              {page}
            </button>
          ))}

          <button
            onClick={() => changePage(currentPage + 1)}
            hidden={currentPage === totalPages || filtered.length === 0}
            aria-label="Next page"
            className={pageButton}
          >
            &gt;
          </button>
        </nav>
      </div>
    </>
  );
}
