"use client";

import { Fragment, useState, type ReactNode } from "react";

const SHOWN_RELATED = 6;

export type RelatedItem = string | { label: string; href?: string };

/**
 * One line of the ledger: rank, who, a bar scaled to the largest PR count in
 * the list, the count itself, and the related names underneath.
 */
export default function OssRow({
  rank,
  avatar,
  name,
  href,
  handle,
  prCount,
  maxPrCount,
  related,
}: {
  rank: number;
  avatar: ReactNode;
  name: string;
  href?: string;
  handle?: string;
  prCount: number;
  maxPrCount: number;
  related: RelatedItem[];
}) {
  const share = maxPrCount > 0 ? (prCount / maxPrCount) * 100 : 0;
  const [expanded, setExpanded] = useState(false);
  const hiddenCount = Math.max(0, related.length - SHOWN_RELATED);
  const shown = expanded ? related : related.slice(0, SHOWN_RELATED);

  return (
    <li className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-t border-rule py-4 md:grid-cols-[2.5rem_minmax(0,17rem)_minmax(0,1fr)_5.5rem] md:gap-x-5">
      <span className="text-sm text-fg-muted tabular-nums">{rank}</span>

      <div className="flex min-w-0 items-center gap-3">
        {avatar}
        <p className="min-w-0 truncate font-medium">
          {href ? (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="underline-offset-4 hover:underline"
            >
              {name}
            </a>
          ) : (
            name
          )}
          {handle && (
            <span className="ml-2 text-sm font-normal text-fg-muted">
              {handle}
            </span>
          )}
        </p>
      </div>

      <div
        aria-hidden
        className="col-span-3 col-start-1 row-start-2 h-1.5 bg-page-sunk md:col-span-1 md:col-start-3 md:row-start-1"
      >
        <div
          className="h-full min-w-0.5 bg-pbgreen"
          style={{ width: `${share}%` }}
        />
      </div>

      <p className="col-start-3 row-start-1 text-right text-sm text-fg-body md:col-start-4">
        <span className="mr-1 text-lg font-medium tracking-[-0.02em] text-fg tabular-nums">
          {prCount}
        </span>{" "}
        PRs
      </p>

      {related.length > 0 && (
        <p className="col-span-3 text-sm text-fg-muted md:col-span-3 md:col-start-2">
          {shown.map((item, idx) => {
            const label = typeof item === "string" ? item : item.label;
            const itemHref = typeof item === "string" ? undefined : item.href;
            return (
              <Fragment key={`${label}-${idx}`}>
                {idx > 0 && ", "}
                {itemHref ? (
                  <a
                    href={itemHref}
                    target="_blank"
                    rel="noreferrer"
                    className="underline-offset-4 hover:text-fg hover:underline"
                  >
                    {label}
                  </a>
                ) : (
                  label
                )}
              </Fragment>
            );
          })}
          {hiddenCount > 0 && !expanded && (
            <button
              onClick={() => setExpanded(true)}
              className="ml-1 cursor-pointer text-fg-body underline decoration-rule underline-offset-4 hover:decoration-fg"
            >
              and {hiddenCount} more
            </button>
          )}
        </p>
      )}
    </li>
  );
}
