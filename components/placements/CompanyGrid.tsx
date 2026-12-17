"use client";

import { useState } from "react";
import SectionRow from "@/components/ui/SectionRow";
import { HEADLINER_COMPANIES, OTHER_COMPANIES } from "@/lib/placements-data";

function CompanyLogo({ name, domain }: { name: string; domain?: string }) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  if (!domain || failed) {
    return (
      <div className="flex size-9 items-center justify-center rounded-xs bg-page-sunk text-[10px] font-semibold text-fg-muted">
        {initials}
      </div>
    );
  }

  return (
    <div className="flex size-9 items-center justify-center rounded-xs bg-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`https://www.google.com/s2/favicons?domain=${domain}&sz=64`}
        alt={`${name} logo`}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className="size-2/3 object-contain"
      />
    </div>
  );
}

export default function CompanyGrid() {
  return (
    <div id="placements-companies" className="mt-14 md:mt-20">
      <SectionRow title="Where the batch landed.">
        <p className="max-w-[46ch] lede">
          A roster of the companies that hired us this year, sorted by impact
          rather than alphabetically.
        </p>

        <ul className="mt-10 grid gap-x-10 md:grid-cols-2">
          {HEADLINER_COMPANIES.map((company) => (
            <li
              key={company.name}
              className="flex items-center gap-4 border-t border-rule py-4"
            >
              <CompanyLogo name={company.name} domain={company.domain} />
              <div className="min-w-0 flex-1">
                <p className="title-item">{company.name}</p>
                {company.note && (
                  <p className="text-sm text-fg-muted">{company.note}</p>
                )}
              </div>
              <p className="text-[15px] text-fg-body tabular-nums">
                <span className="mr-1.5 text-2xl font-medium tracking-[-0.03em] text-fg">
                  {company.offers}
                </span>{" "}
                {company.offers === 1 ? "offer" : "offers"}
              </p>
            </li>
          ))}
        </ul>

        <h3 className="mt-12 text-[15px] font-medium">
          Additional offers from
        </h3>
        <p className="mt-2 max-w-[70ch] text-fg-body">
          {OTHER_COMPANIES.map((company) => company.name).join(", ")}
        </p>
      </SectionRow>
    </div>
  );
}
