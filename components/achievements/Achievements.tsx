"use client";

import { useState, useRef, useMemo } from "react";
import dynamic from "next/dynamic";
import { useLenis } from "lenis/react";
import PageHeader from "@/components/ui/PageHeader";
import SearchField from "@/components/ui/SearchField";
import { AchievementCard } from "@/components/achievements/AchievementsCard";
import { useAuthStore } from "@/lib/store/auth";
import type { AchievementsAdminDialogsHandle } from "./AchievementsAdminDialogs";

const AchievementsAdminDialogs = dynamic(() => import("./AchievementsAdminDialogs"));

type AchievementEntry = { title: string; description?: string; url?: string };

type AchievementsDoc = {
  _id: string;
  name: string;
  imageUrl?: string;
  achivements: {
    GSoC?: AchievementEntry[];
    LFX?: AchievementEntry[];
    MITACS?: AchievementEntry[];
    SIH?: AchievementEntry[];
    LIFT?: AchievementEntry[];
    Hackathons?: AchievementEntry[];
    CP?: AchievementEntry[];
    ACM?: AchievementEntry[];
    CTF?: AchievementEntry[];
    GHCI?: AchievementEntry[];
    Certifications?: AchievementEntry[];
  };
};

const DB_CATEGORIES = [
  "GSoC",
  "LFX",
  "MITACS",
  "SIH",
  "LIFT",
  "Hackathons",
  "CP",
  "ACM",
  "CTF",
  "GHCI",
  "Certifications",
] as const;
type DbCategory = (typeof DB_CATEGORIES)[number];

const HIERARCHY: DbCategory[] = [
  "LFX",
  "GSoC",
  "MITACS",
  "SIH",
  "CTF",
  "Hackathons",
  "CP",
  "ACM",
  "LIFT",
  "GHCI",
  "Certifications",
]

const CATEGORY_FILTER_MAP: Record<DbCategory, string> = {
  GSoC: "GSOC",
  LFX: "LFX",
  MITACS: "MITACS",
  SIH: "SIH",
  LIFT: "LIFT",
  Hackathons: "HACKATHONS",
  CP: "CP",
  ACM: "ACM",
  CTF: "CTF",
  GHCI: "GHCI",
  Certifications: "CERTIFICATIONS",
};

const FILTER_CATEGORIES = [
  "ALL",
  "HACKATHONS",
  "GSOC",
  "LFX",
  "MITACS",
  "SIH",
  "LIFT",
  "ACM",
  "CP",
  "CTF",
  "GHCI",
  "CERTIFICATIONS",
];

/**
 * Categories that are highlighted together when a filter button is clicked.
 * E.g. clicking HACKATHONS also highlights SIH entries since SIH is a hackathon.
 */
const FILTER_GROUP: Partial<Record<string, string[]>> = {
  HACKATHONS: ["HACKATHONS", "SIH"],
};

/** Returns the set of category strings that should be active for a given filter.
 *  An empty array means "ALL" — every item is highlighted. */
function getActiveFilters(filter: string): string[] {
  if (filter === "ALL") return [];
  return FILTER_GROUP[filter] ?? [filter];
}

const FILTER_LABELS: Record<string, string> = {
  ALL: "All",
  HACKATHONS: "Hackathons",
  GSOC: "GSoC",
  MITACS: "Mitacs",
  CERTIFICATIONS: "Certifications",
};

const PAGE_SIZE = 25;

function docToDisplayMember(doc: AchievementsDoc) {
  const items: { event: string; result: string; category: string; url?: string }[] = [];

  for (const cat of DB_CATEGORIES) {
    const entries = doc.achivements[cat] ?? [];
    for (const entry of entries) {
      items.push({
        event: entry.title,
        result: entry.description ?? "",
        category: CATEGORY_FILTER_MAP[cat],
        url: entry.url || undefined,
      });
    }
  }

  return { name: doc.name, avatar: doc.imageUrl, achievements: items };
}

export default function Achievements({
  initialDocs,
}: {
  initialDocs: AchievementsDoc[];
}) {
  const [docs, setDocs] = useState<AchievementsDoc[]>(initialDocs);
  const [activeCategory, setActiveCategory] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const { authenticated } = useAuthStore();
  const lenis = useLenis();
  const listRef = useRef<HTMLDivElement>(null);
  const adminDialogsRef = useRef<AchievementsAdminDialogsHandle>(null);

  const countAchievements = (doc: AchievementsDoc) =>
    DB_CATEGORIES.reduce(
      (sum, cat) => sum + (doc.achivements[cat]?.length ?? 0),
      0,
    );

  const filteredDocs = docs
    .filter((doc) => {
      const member = docToDisplayMember(doc);
      const activeFilters = getActiveFilters(activeCategory);
      const matchesCategory =
        activeCategory === "ALL" ||
        member.achievements.some((item) =>
          activeFilters.includes(item.category),
        );
      const matchesSearch =
        searchQuery.trim() === "" ||
        doc.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      const diff = countAchievements(b) - countAchievements(a);
      if (diff !== 0) return diff;

      for (const category of HIERARCHY) {

        const auraDiff =(b.achivements[category]?.length ?? 0) - (a.achivements[category]?.length ?? 0);

        if (auraDiff != 0){
          return auraDiff
        }
      }

      return a.name.localeCompare(b.name);
    });

  /** Every category with the number of entries it holds across all members. */
  const categoryIndex = useMemo(() => {
    const entries = docs.flatMap((doc) => docToDisplayMember(doc).achievements);
    return FILTER_CATEGORIES.map((category) => {
      const filters = getActiveFilters(category);
      return {
        id: category,
        label: FILTER_LABELS[category] ?? category,
        count:
          filters.length === 0
            ? entries.length
            : entries.filter((entry) => filters.includes(entry.category)).length,
      };
    }).filter((category) => category.count > 0);
  }, [docs]);

  const selectCategory = (category: string) => {
    setActiveCategory(category);
    setVisibleCount(PAGE_SIZE);

    // A new category is a new list, so start it from its top. The list's scroll margin is
    // where it rests under the navbar; anything below that is already in view and stays put.
    const list = listRef.current;
    if (!list) return;
    const restingTop = Number.parseFloat(getComputedStyle(list).scrollMarginTop);
    if (list.getBoundingClientRect().top >= restingTop) return;
    // Lenis owns the scroll position, so go through it or an in-flight glide carries on.
    if (lenis) lenis.scrollTo(list, { immediate: true });
    else list.scrollIntoView({ block: "start" });
  };

  return (
    <main>
      <PageHeader title="We Build. We Ship. We Win.">
        A showcase of achievements by the talented members of Point Blank
      </PageHeader>

      <div className="wrap grid gap-8 pb-24 pt-8 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-12 md:pt-14">
        <nav
          aria-label="Categories"
          className="-mx-5 flex gap-1 overflow-x-auto px-5 md:sticky md:top-24 md:mx-0 md:flex-col md:self-start md:overflow-visible md:px-0"
        >
          {categoryIndex.map((category) => (
            <button
              key={category.id}
              onClick={() => selectCategory(category.id)}
              aria-pressed={activeCategory === category.id}
              className="flex shrink-0 cursor-pointer items-baseline justify-between gap-3 border-b-2 border-transparent px-1 py-2 text-[15px] text-fg-muted transition-colors hover:text-fg aria-pressed:border-pbgreen aria-pressed:font-medium aria-pressed:text-fg md:border-b-0 md:border-l-2 md:py-1.5 md:pl-4 md:pr-0"
            >
              {category.label}
              <span className="text-sm tabular-nums">{category.count}</span>
            </button>
          ))}
        </nav>

        <div ref={listRef} className="min-w-0 scroll-mt-24">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <SearchField
              value={searchQuery}
              onChange={(value) => {
                setSearchQuery(value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Search members..."
              className="w-full sm:w-72"
            />
            {authenticated && (
              <button onClick={() => adminDialogsRef.current?.openAdd()} className="btn btn-solid">
                + Add Achievement
              </button>
            )}
          </div>

          {filteredDocs.length > 0 ? (
            <div className="border-b border-rule">
              {filteredDocs.slice(0, visibleCount).map((doc) => (
                <AchievementCard
                  key={doc._id}
                  member={docToDisplayMember(doc)}
                  activeFilters={getActiveFilters(activeCategory)}
                  actions={
                    authenticated && (
                      <div className="mt-1 flex gap-4 text-sm">
                        <button
                          onClick={() => adminDialogsRef.current?.openEdit(doc)}
                          className="cursor-pointer underline underline-offset-4"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => adminDialogsRef.current?.setDeleteDoc(doc)}
                          className="cursor-pointer text-danger underline underline-offset-4"
                        >
                          Delete
                        </button>
                      </div>
                    )
                  }
                />
              ))}
            </div>
          ) : (
            <p className="py-12 text-fg-muted">
              No members found{searchQuery ? ` for "${searchQuery}"` : ""}.
            </p>
          )}

          {visibleCount < filteredDocs.length && (
            <button
              onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
              className="btn btn-line mt-8"
            >
              View More
            </button>
          )}
        </div>
      </div>

      {authenticated && (
        <AchievementsAdminDialogs ref={adminDialogsRef} docs={docs} setDocs={setDocs} />
      )}
    </main>
  );
}
