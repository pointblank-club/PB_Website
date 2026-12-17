"use client";

import { useEffect, useState } from "react";
import type { MergedPr, PrsResponse } from "@/components/oss/types";

const LATEST_MERGES = 8;
const ENDPOINT = `/api/contributionsV2?view=prs&limit=${LATEST_MERGES}`;

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const rowClass =
  "grid gap-x-8 gap-y-1 border-t border-rule py-4 md:grid-cols-[7rem_minmax(0,1fr)_12rem]";

/**
 * The most recent merged pull requests, newest first, each linking to the real PR.
 * The rest of the page is rendered on the server from cached data; this list is
 * fetched here so it stays current without adding a database call to every page view.
 */
export default function OssLatestMerges() {
  const [merges, setMerges] = useState<MergedPr[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(ENDPOINT)
      .then((res) =>
        res.ok ? (res.json() as Promise<PrsResponse>) : Promise.reject(),
      )
      .then((json) => !cancelled && setMerges(json.data))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  // The section is extra; if it cannot load, the ledger below stands on its own.
  if (failed || merges?.length === 0) return null;

  return (
    <section aria-labelledby="latest-merges" className="mb-16 md:mb-20">
      <h2 id="latest-merges" className="title-section">
        Latest merges
      </h2>
      <ol className="mt-6 border-b border-rule" aria-busy={merges === null}>
        {merges === null
          ? // Placeholder rows hold the section's height so the ledger does not jump when the list arrives.
            Array.from({ length: LATEST_MERGES }, (_, index) => (
              <li key={index} aria-hidden className={rowClass}>
                <span className="h-5 w-20 bg-page-sunk" />
                <span className="h-11 bg-page-sunk md:max-w-xl" />
                <span className="h-5 w-28 bg-page-sunk md:justify-self-end" />
              </li>
            ))
          : merges.map((pr) => (
              <li key={pr.url} className={rowClass}>
                <time
                  dateTime={pr.mergedAt}
                  className="text-sm text-fg-muted tabular-nums md:pt-0.5"
                >
                  {dateFormat.format(new Date(pr.mergedAt))}
                </time>
                <div className="min-w-0">
                  <a
                    href={pr.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium wrap-break-word underline decoration-rule underline-offset-4 hover:decoration-fg"
                  >
                    {pr.title}
                  </a>
                  <p className="mt-0.5 truncate text-sm text-fg-muted">
                    {pr.repoFullName}
                  </p>
                </div>
                <p className="text-[15px] text-fg-body md:text-right">
                  {pr.memberName}
                </p>
              </li>
            ))}
      </ol>
    </section>
  );
}
