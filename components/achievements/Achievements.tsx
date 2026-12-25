"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { X, Plus, ChevronDown } from "lucide-react";
import { useLenis } from "lenis/react";
import PageHeader from "@/components/ui/PageHeader";
import SearchField from "@/components/ui/SearchField";
import { AchievementCard } from "@/components/achievements/AchievementsCard";
import { useAuthStore } from "@/lib/store/auth";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Image from "next/image";
import { serializeId } from "@/lib/utils";
import {
  supportsLink,
  linkConfig,
  officialLinkWarning,
} from "@/lib/achievementLinkHints";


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

type MemberOption = {
  _id: string;
  name: string;
  imageUrl?: string;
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

  const [addOpen, setAddOpen] = useState(false);
  const [allMembers, setAllMembers] = useState<MemberOption[]>([]);
  const [memberSearch, setMemberSearch] = useState("");
  const [memberDropdownOpen, setMemberDropdownOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<MemberOption | null>(
    null,
  );
  const [addCategory, setAddCategory] = useState<DbCategory>("GSoC");
  const [addTitle, setAddTitle] = useState("");
  const [addDesc, setAddDesc] = useState("");
  const [addUrl, setAddUrl] = useState("");
  const [addError, setAddError] = useState("");
  const [addSaving, setAddSaving] = useState(false);
  const memberDropdownRef = useRef<HTMLDivElement>(null);

  const [editDoc, setEditDoc] = useState<AchievementsDoc | null>(null);
  const [editAchivements, setEditAchivements] = useState<
    AchievementsDoc["achivements"]
  >({});
  const [newEntryCategory, setNewEntryCategory] = useState<DbCategory>("GSoC");
  const [newEntryTitle, setNewEntryTitle] = useState("");
  const [newEntryDesc, setNewEntryDesc] = useState("");
  const [newEntryUrl, setNewEntryUrl] = useState("");
  const [editError, setEditError] = useState("");
  const [editSaving, setEditSaving] = useState(false);

  const [deleteDoc, setDeleteDoc] = useState<AchievementsDoc | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        memberDropdownRef.current &&
        !memberDropdownRef.current.contains(e.target as Node)
      ) {
        setMemberDropdownOpen(false);
      }
    };
    if (memberDropdownOpen) {
      document.addEventListener("mousedown", handler);
      return () => document.removeEventListener("mousedown", handler);
    }
  }, [memberDropdownOpen]);

  const openAdd = async () => {
    setSelectedMember(null);
    setMemberSearch("");
    setAddCategory("GSoC");
    setAddTitle("");
    setAddDesc("");
    setAddUrl("");
    setAddError("");
    setAddOpen(true);

    if (allMembers.length === 0) {
      try {
        const res = await fetch("/api/members");
        const data = await res.json();
        setAllMembers(
          (data.members ?? []).map(
            (m: { _id: string; name: string; imageUrl?: string }) => ({
              _id: m._id,
              name: m.name,
              imageUrl: m.imageUrl,
            }),
          ),
        );
      } catch {
        // silently fail — dropdown will be empty
      }
    }
  };

  const openEdit = (doc: AchievementsDoc) => {
    setEditDoc(doc);
    setEditAchivements(JSON.parse(JSON.stringify(doc.achivements)));
    setNewEntryCategory("GSoC");
    setNewEntryTitle("");
    setNewEntryDesc("");
    setNewEntryUrl("");
    setEditError("");
  };

  const handleAddSave = async () => {
    if (!selectedMember || !addTitle) return;
    setAddSaving(true);
    try {
      const existingDoc = docs.find((d) => d.name === selectedMember.name);

      if (existingDoc) {
        const updatedDoc: AchievementsDoc = {
          ...existingDoc,
          achivements: {
            ...existingDoc.achivements,
            [addCategory]: [
              ...(existingDoc.achivements[addCategory] ?? []),
              { title: addTitle, description: addDesc, url: supportsLink(addCategory) ? addUrl.trim() : undefined },
            ],
          },
        };
        const res = await fetch("/api/achievements", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(updatedDoc),
        });
        const data = await res.json();
        if (data.success) {
          setDocs((prev) =>
            prev.map((d) => (d._id === existingDoc._id ? updatedDoc : d)),
          );
          setAddOpen(false);
        } 
        else {
          setAddError(data.error ?? "Failed to save");
        }
      } else {
        const payload = {
          name: selectedMember.name,
          imageUrl: selectedMember.imageUrl ?? "",
          achivements: {
            [addCategory]: [{ title: addTitle, description: addDesc, url: supportsLink(addCategory) ? addUrl.trim() : undefined }],
          },
        };
        const res = await fetch("/api/achievements", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data.success && data.achievement) {
          const newDoc: AchievementsDoc = serializeId(
            data.achievement,
          ) as AchievementsDoc;
          setDocs((prev) => [...prev, newDoc]);
          setAddOpen(false);
        } else {
          setAddError(data.error ?? "Failed to save");
        }
      }
    } finally {
      setAddSaving(false);
    }
  };

  const handleAddNewEntry = () => {
    if (!newEntryTitle) return;
    setEditAchivements((prev) => ({
      ...prev,
      [newEntryCategory]: [
        ...(prev[newEntryCategory] ?? []),
        { title: newEntryTitle, description: newEntryDesc, url:
            supportsLink(newEntryCategory) && newEntryUrl.trim() ? newEntryUrl.trim(): undefined, },
      ],
    }));
    setNewEntryTitle("");
    setNewEntryDesc("");
    setNewEntryUrl("");
  };

  const handleEntryUrlChange = (
    cat: DbCategory,
    idx: number,
    value: string,
  ) => {
    setEditAchivements((prev) => ({
      ...prev,
      [cat]: (prev[cat] ?? []).map((entry, i) =>
        i === idx ? { ...entry, url: value } : entry,
      ),
    }));
   };

  // entries that still have no link (shown as a nudge in the editor)
  const missingLinkCount = DB_CATEGORIES.filter(supportsLink).reduce(
    (sum, cat) =>
      sum + (editAchivements[cat] ?? []).filter((e) => !e.url?.trim()).length,
    0,
  );

  const handleRemoveEntry = (cat: DbCategory, idx: number) => {
    setEditAchivements((prev) => ({
      ...prev,
      [cat]: (prev[cat] ?? []).filter((_, i) => i !== idx),
    }));
  };

  const handleEditSave = async () => {
    if (!editDoc) return;
    setEditSaving(true);
    try {
      const payload = { ...editDoc, achivements: editAchivements };
      const res = await fetch("/api/achievements", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        setDocs((prev) =>
          prev.map((d) => (d._id === editDoc._id ? payload : d)),
        );
        setEditDoc(null);
         } else {
            setEditError(data.error ?? "Failed to save");
      }
    } finally {
      setEditSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteDoc) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/achievements?id=${deleteDoc._id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setDocs((prev) => prev.filter((d) => d._id !== deleteDoc._id));
        setDeleteDoc(null);
      }
    } finally {
      setDeleting(false);
    }
  };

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

  const filteredMemberOptions = allMembers.filter((m) =>
    m.name.toLowerCase().includes(memberSearch.toLowerCase()),
  );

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
              <button onClick={openAdd} className="btn btn-solid">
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
                          onClick={() => openEdit(doc)}
                          className="cursor-pointer underline underline-offset-4"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => setDeleteDoc(doc)}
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
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogContent className="dark bg-pbpages border-pbborder text-white max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-white text-base">
                Add Achievement
              </DialogTitle>
            </DialogHeader>

            <div className="flex flex-col gap-4 py-2">
              {/* Member searchable dropdown */}
              <div className="flex flex-col gap-1.5">
                <Label className="text-pbtext text-xs">
                  Member<span className="text-pbgreen ml-0.5">*</span>
                </Label>
                <div className="relative" ref={memberDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setMemberDropdownOpen((o) => !o)}
                    className="w-full flex items-center justify-between bg-pbgray border border-pbborder text-white text-sm rounded-md px-3 h-9 hover:border-pbgreen transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {selectedMember ? (
                        <>
                          <div className="w-5 h-5 rounded-full shrink-0 overflow-hidden bg-white/10 flex items-center justify-center text-[9px] font-bold text-white">
                            {selectedMember.imageUrl ? (
                              <Image
                                src={selectedMember.imageUrl}
                                alt={selectedMember.name}
                                className="w-full h-full object-cover"
                                width={20}
                                height={20}
                              />
                            ) : (
                              selectedMember.name
                                .split(" ")
                                .map((n) => n[0])
                                .join("")
                                .slice(0, 2)
                            )}
                          </div>
                          <span className="text-white truncate">
                            {selectedMember.name}
                          </span>
                        </>
                      ) : (
                        <span className="text-white/40 text-xs">
                          Select a member...
                        </span>
                      )}
                    </div>
                    <ChevronDown
                      size={14}
                      className="text-pbtext shrink-0 ml-2"
                    />
                  </button>

                  {memberDropdownOpen && (
                    <div className="absolute z-50 mt-1 w-full bg-pbgray border border-pbborder rounded-md shadow-lg flex flex-col max-h-60">
                      <div className="p-2 border-b border-pbborder shrink-0">
                        <input
                          type="text"
                          placeholder="Search members..."
                          value={memberSearch}
                          onChange={(e) => setMemberSearch(e.target.value)}
                          className="w-full bg-transparent text-white text-xs placeholder-white/40 outline-none px-1 py-0.5"
                          autoFocus
                        />
                      </div>
                      <div className="overflow-y-auto">
                        {filteredMemberOptions.length === 0 ? (
                          <p className="text-pbtext text-xs text-center py-3">
                            No members found
                          </p>
                        ) : (
                          filteredMemberOptions.map((m) => (
                            <button
                              key={m._id}
                              type="button"
                              onClick={() => {
                                setSelectedMember(m);
                                setMemberDropdownOpen(false);
                                setMemberSearch("");
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-white hover:bg-white/5 transition-colors cursor-pointer"
                            >
                              <div className="w-6 h-6 rounded-full shrink-0 overflow-hidden bg-white/10 flex items-center justify-center text-[9px] font-bold text-white">
                                {m.imageUrl ? (
                                  <Image
                                    src={m.imageUrl}
                                    alt={m.name}
                                    className="w-full h-full object-cover"
                                    width={20}
                                    height={20}
                                  />
                                ) : (
                                  m.name
                                    .split(" ")
                                    .map((n) => n[0])
                                    .join("")
                                    .slice(0, 2)
                                )}
                              </div>
                              <span className="truncate">{m.name}</span>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Category */}
              <div className="flex flex-col gap-1.5">
                <Label className="text-pbtext text-xs">
                  Category<span className="text-pbgreen ml-0.5">*</span>
                </Label>
                <Select
                  value={addCategory}
                  onValueChange={(v) => {
                    setAddCategory(v as DbCategory);
                    if (!supportsLink(v)) setAddUrl("");
                    setAddError("");
                  }}
                >
                  <SelectTrigger className="w-full bg-pbgray border-pbborder text-white h-8 focus:ring-pbgreen/20 focus:border-pbgreen">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="dark bg-pbgray border-pbborder text-white">
                    {DB_CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Title */}
              <div className="flex flex-col gap-1.5">
                <Label className="text-pbtext text-xs">
                  Title / Event<span className="text-pbgreen ml-0.5">*</span>
                </Label>
                <Input
                  type="text"
                  value={addTitle}
                  onChange={(e) => setAddTitle(e.target.value)}
                  placeholder="e.g. GSoC '24"
                  className="bg-pbgray border-pbborder text-white placeholder:text-pbtext/50 focus-visible:border-pbgreen focus-visible:ring-pbgreen/20 h-8"
                />
              </div>

              {/* Description */}
              <div className="flex flex-col gap-1.5">
                <Label className="text-pbtext text-xs">
                  Description / Result
                </Label>
                <Input
                  type="text"
                  value={addDesc}
                  onChange={(e) => setAddDesc(e.target.value)}
                  placeholder="e.g. @Keploy, Winner, Top 5%"
                  className="bg-pbgray border-pbborder text-white placeholder:text-pbtext/50 focus-visible:border-pbgreen focus-visible:ring-pbgreen/20 h-8"
                />
              </div>
              {/* Proof link — GSoC and LFX only */}
              {supportsLink(addCategory) && (
                <div className="flex flex-col gap-1.5">
                  <Label className="text-pbtext text-xs">
                    {linkConfig(addCategory).label}
                  </Label>
                  <Input
                    type="url"
                    value={addUrl}
                    onChange={(e) => setAddUrl(e.target.value)}
                    placeholder={linkConfig(addCategory).placeholder}
                    className="bg-pbgray border-pbborder text-white placeholder:text-pbtext/50 focus-visible:border-pbgreen focus-visible:ring-pbgreen/20 h-8"
                  />
                  {officialLinkWarning(addCategory, addUrl) && (
                    <p className="text-[11px] text-yellow-500/90">
                      {officialLinkWarning(addCategory, addUrl)}
                    </p>
                  )}
                </div>
              )}
              {addError && <p className="text-xs text-red-400">{addError}</p>}
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => setAddOpen(false)}
                className="border-pbborder text-pbtext hover:text-white hover:border-white bg-transparent flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleAddSave}
                disabled={addSaving || !selectedMember || !addTitle}
                className="bg-pbgreen text-black hover:bg-pbgreen/90 font-medium flex-1"
              >
                {addSaving ? "Saving…" : "Save"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {authenticated && (
        <Dialog
          open={!!editDoc}
          onOpenChange={(open) => !open && setEditDoc(null)}
        >
          <DialogContent className="dark bg-pbpages border-pbborder text-white max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-white text-base">
                Edit Achievements — {editDoc?.name}
              </DialogTitle>
            </DialogHeader>

            <div className="flex flex-col gap-4 py-2">
              {missingLinkCount > 0 && (
                <p className="text-[11px] text-yellow-500/90">
                  {missingLinkCount} {" "}
                  {missingLinkCount === 1 ? "entry has" : "entries have"} no
                  links yet.
                </p>
              )}
              {/* Existing entries per category */}
              {DB_CATEGORIES.map((cat) => {
                const entries = editAchivements[cat] ?? [];
                if (entries.length === 0) return null;
                return (
                  <div key={cat} className="flex flex-col gap-2">
                    <p className="text-xs font-semibold text-pbgreen uppercase tracking-wide">
                      {cat}
                    </p>
                    {entries.map((entry, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 bg-pbgray border border-pbborder rounded-lg px-3 py-2"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-white truncate">
                            {entry.title}
                          </p>
                          {entry.description && (
                            <p className="text-xs text-pbtext truncate">
                              {entry.description}
                            </p>
                          )}
                          {supportsLink(cat) && (
                            <div className="mt-1.5">
                              <Input
                                type="url"
                                value={entry.url ?? ""}
                                onChange={(e) =>
                                  handleEntryUrlChange(cat, idx, e.target.value)
                                }
                                placeholder={linkConfig(cat).placeholder}
                                aria-label={`${linkConfig(cat).label} for ${entry.title}`}
                                className="bg-pbpages border-pbborder text-white text-xs placeholder:text-pbtext/40 focus-visible:border-pbgreen focus-visible:ring-pbgreen/20 h-7"
                              />
                              {officialLinkWarning(cat, entry.url) && (
                                <p className="text-[10px] text-yellow-500/90 mt-1">
                                  {officialLinkWarning(cat, entry.url)}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveEntry(cat, idx)}
                          className="shrink-0 p-1 rounded hover:bg-red-500/20 text-pbtext hover:text-red-400 transition-colors cursor-pointer"
                          title="Remove entry"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                );
              })}

              {/* Add new entry section */}
              <div className="border border-dashed border-pbborder rounded-lg p-3 flex flex-col gap-3">
                <p className="text-xs text-pbtext font-medium">Add Entry</p>
                <Select
                  value={newEntryCategory}
                  onValueChange={(v) => {
                    setNewEntryCategory(v as DbCategory);
                    if (!supportsLink(v)) setNewEntryUrl("");
                  }}
                >
                  <SelectTrigger className="w-full bg-pbgray border-pbborder text-white h-8 focus:ring-pbgreen/20 focus:border-pbgreen">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="dark bg-pbgray border-pbborder text-white">
                    {DB_CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  type="text"
                  value={newEntryTitle}
                  onChange={(e) => setNewEntryTitle(e.target.value)}
                  placeholder="Title / Event *"
                  className="bg-pbgray border-pbborder text-white placeholder:text-pbtext/50 focus-visible:border-pbgreen focus-visible:ring-pbgreen/20 h-8"
                />
                <Input
                  type="text"
                  value={newEntryDesc}
                  onChange={(e) => setNewEntryDesc(e.target.value)}
                  placeholder="Description / Result"
                  className="bg-pbgray border-pbborder text-white placeholder:text-pbtext/50 focus-visible:border-pbgreen focus-visible:ring-pbgreen/20 h-8"
                />
                {supportsLink(newEntryCategory) && (
                  <>
                    <Input
                      type="url"
                      value={newEntryUrl}
                      onChange={(e) => setNewEntryUrl(e.target.value)}
                      placeholder={linkConfig(newEntryCategory).placeholder}
                      aria-label={linkConfig(newEntryCategory).label}
                      className="bg-pbgray border-pbborder text-white placeholder:text-pbtext/50 focus-visible:border-pbgreen focus-visible:ring-pbgreen/20 h-8"
                    />
                    {officialLinkWarning(newEntryCategory, newEntryUrl) && (
                      <p className="text-[11px] text-yellow-500/90 -mt-1">
                        {officialLinkWarning(newEntryCategory, newEntryUrl)}
                      </p>
                    )}
                  </>
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAddNewEntry}
                  disabled={!newEntryTitle}
                  className="border-pbborder text-pbtext hover:text-white hover:border-pbgreen bg-transparent h-8 text-xs cursor-pointer"
                >
                  <Plus size={12} className="mr-1" />
                  Add Entry
                </Button>
              </div>
            </div>

          {editError && <p className="text-xs text-red-400">{editError}</p>}
            <DialogFooter className="gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => setEditDoc(null)}
                className="border-pbborder text-pbtext hover:text-white hover:border-white bg-transparent flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleEditSave}
                disabled={editSaving}
                className="bg-pbgreen text-black hover:bg-pbgreen/90 font-medium flex-1"
              >
                {editSaving ? "Saving…" : "Save"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {authenticated && (
        <Dialog
          open={!!deleteDoc}
          onOpenChange={(open) => !open && setDeleteDoc(null)}
        >
          <DialogContent className="dark bg-pbpages border-pbborder text-white max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-white text-base">
                Delete Achievement
              </DialogTitle>
            </DialogHeader>
            <p className="text-pbtext text-sm py-2">
              Are you sure you want to delete all achievements for{" "}
              <span className="text-white font-medium">{deleteDoc?.name}</span>?
              This action cannot be undone.
            </p>
            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                onClick={() => setDeleteDoc(null)}
                className="border-pbborder text-pbtext hover:text-white hover:border-white bg-transparent flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleDelete}
                disabled={deleting}
                className="bg-red-500 hover:bg-red-600 text-white font-medium flex-1"
              >
                {deleting ? "Deleting…" : "Delete"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </main>
  );
}
