"use client";

import { useState, useRef, useMemo } from "react";
import dynamic from "next/dynamic";
import { useAuthStore } from "@/lib/store/auth";
import { type Talk } from "@/lib/db/models/talks";
import ImageGallery from "@/components/ui/ImageGallery";
import PageHeader from "@/components/ui/PageHeader";
import SearchField from "@/components/ui/SearchField";
import TabBar from "@/components/ui/TabBar";
import type { TalksAdminDialogsHandle } from "./TalksAdminDialogs";

const TalksAdminDialogs = dynamic(() => import("./TalksAdminDialogs"));

type TabType = "all" | "conference" | "talks" | "other";

const TABS: { id: TabType; label: string }[] = [
  { id: "all", label: "All" },
  { id: "conference", label: "Conference" },
  { id: "talks", label: "Talks" },
  { id: "other", label: "Other" },
];

const PAGE_SIZE = 9;

function Speakers({ names, linkedins }: { names: string; linkedins?: string }) {
  const urls = linkedins ? linkedins.split(",") : [];
  return (
    <p className="mt-1 text-[15px]">
      {names.split(",").map((name, i) => {
        // Some stored profile links have no scheme; without one the browser treats them as a path on this site.
        const raw = urls[i]?.trim();
        const url = raw && !/^https?:\/\//.test(raw) ? `https://${raw}` : raw;
        return (
          <span key={i}>
            {i > 0 && ", "}
            {url ? (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-rule underline-offset-4 hover:decoration-fg"
              >
                {name.trim()}
              </a>
            ) : (
              name.trim()
            )}
          </span>
        );
      })}
    </p>
  );
}

const getLinkedinUsername = (url: string) => {
  try {
    const parsed = new URL(url.trim());
    const parts = parsed.pathname.split("/").filter(Boolean);
    return parts[0] === "in" && parts[1]
      ? parts[1].toLowerCase()
      : "";
  } catch {
    return "";
  }
};

export default function Talks(props: { talks: Talk[] }) {
  const [talks, setTalks] = useState<Talk[]>(props.talks);
  const [activeTab, setActiveTab] = useState<TabType>("all");
  const { authenticated } = useAuthStore();
  const adminDialogsRef = useRef<TalksAdminDialogsHandle>(null);

  const [expanded, setExpanded] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);


  const [searchQuery, setSearchQuery] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    const params = new URLSearchParams(window.location.search);
    const firstKey = params.keys().next().value;
    return firstKey || null;
  });



  const filteredTalks = useMemo(() => {
    return (activeTab === "all" ? talks : talks.filter((t) => t.type === activeTab))
      .filter((talk) => {
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        if (talk.title.toLowerCase().includes(q)) return true;
        if (talk.description.toLowerCase().includes(q)) return true;
        if (talk.name.toLowerCase().includes(q)) return true;
        return talk.speakers.split(",").some((s, i) => {
          const name = s.trim().toLowerCase();
          const username = getLinkedinUsername(talk.speakerLinkedins?.split(",")[i] || "");
          return name.includes(q) || username.includes(q);
        });
      })
      .slice()
      .sort((a, b) => Number(new Date(b.date)) - Number(new Date(a.date)));
  }, [talks, activeTab, searchQuery]);



  const updateSearch = (value: string) => {
    const nextUrl = value
      ? `${window.location.pathname}?${encodeURIComponent(value)}${window.location.hash}`
      : `${window.location.pathname}${window.location.hash}`;
    window.history.replaceState({}, "", nextUrl);
    setSearchQuery(value || null);
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <>
      <PageHeader title="We Speak. We Share. We Lead.">
        A showcase of talks and conferences by the talented members of Point
        Blank.
      </PageHeader>

      <div className="wrap pb-24 pt-8 md:pt-12">
        <TabBar
          label="Talk types"
          tabs={TABS}
          active={activeTab}
          onChange={(tab) => {
            setActiveTab(tab);
            setVisibleCount(PAGE_SIZE);
          }}
        />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <SearchField
            value={searchQuery ?? ""}
            onChange={updateSearch}
            className="w-full sm:w-72"
          />
          {authenticated && (
            <button onClick={() => adminDialogsRef.current?.openAdd()} className="btn btn-solid">
              + Add Talk
            </button>
          )}
        </div>

        {filteredTalks.length === 0 && (
          <p className="mt-12 text-fg-muted">No talks found.</p>
        )}

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTalks.slice(0, visibleCount).map((talk, idx) => {
            const id = String(talk._id);
            const isExpanded = expanded === id;
            return (
              <article key={id} className="card flex flex-col">
                <ImageGallery
                  images={talk.images}
                  alt={talk.title}
                  priority={idx === 0}
                />

                <div className="flex min-w-0 flex-1 flex-col p-5">
                  <h2 className="title-item wrap-break-word">{talk.title}</h2>
                  <p className="mt-2 text-sm text-fg-muted">
                    {talk.name},{" "}
                    {new Date(talk.date).toLocaleDateString("en-US", {
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                  <Speakers
                    names={talk.speakers}
                    linkedins={talk.speakerLinkedins}
                  />
                  {isExpanded && (
                    <p className="mt-3 text-[15px] text-fg-body wrap-break-word">
                      {talk.description}
                    </p>
                  )}

                  <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-4 text-sm">
                    <button
                      className="cursor-pointer underline decoration-rule underline-offset-4 hover:decoration-fg"
                      aria-expanded={isExpanded}
                      onClick={() => setExpanded(isExpanded ? null : id)}
                    >
                      {isExpanded ? "Read Less" : "Read More"}
                    </button>
                    {talk.link && (
                      <a
                        href={talk.link.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium underline decoration-pbgreen decoration-2 underline-offset-4"
                      >
                        Watch here
                      </a>
                    )}
                    {authenticated && (
                      <>
                        <button
                          onClick={() => adminDialogsRef.current?.openEdit(talk)}
                          className="cursor-pointer underline underline-offset-4"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => adminDialogsRef.current?.setDeleteTarget(talk)}
                          className="cursor-pointer text-danger underline underline-offset-4"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {visibleCount < filteredTalks.length && (
          <button
            onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
            className="btn btn-line mt-10"
          >
            View More
          </button>
        )}
      </div>

      {authenticated && (
        <TalksAdminDialogs ref={adminDialogsRef} setTalks={setTalks} />
      )}
    </>
  );
}
