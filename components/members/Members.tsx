"use client";

import { useState, useRef } from "react";
import dynamic from "next/dynamic";
import Card from "@/components/members/MembersCard";
import PageHeader from "@/components/ui/PageHeader";
import TabBar from "@/components/ui/TabBar";
import RecruitmentBanner from "@/components/members/RecruitmentBanner";
import { useAuthStore } from "@/lib/store/auth";
import type { MembersAdminDialogsHandle } from "./MembersAdminDialogs";

const MembersAdminDialogs = dynamic(() => import("./MembersAdminDialogs"));

interface Member {
  _id: string;
  name: string;
  role: string;
  company?: string;
  year: "first" | "second" | "third" | "fourth" | "alumni";
  linkedInUrl?: string;
  imageUrl?: string;
  tags?: "lead" | "alumni-lead";
  leadDesc?: string;
}

const yearOrder: Record<string, number> = {
  fourth: 0,
  third: 1,
  second: 2,
  first: 3,
  alumni: 4,
};

const headings = [
  "Current Leads",
  "Alumni Leads",
  "Alumni",
  "Fourth Year",
  "Third Year",
  "Second Year",
  "First Year",
] as const;
type Heading = (typeof headings)[number];

const groupTabs = headings.map((heading) => ({ id: heading, label: heading }));

function groupMembers(members: Member[]): Record<string, Member[]> {
  const groups: Record<string, Member[]> = {
    "Current Leads": [],
    "Alumni Leads": [],
    Alumni: [],
    "Fourth Year": [],
    "Third Year": [],
    "Second Year": [],
    "First Year": [],
  };
  for (const m of members) {
    if (m.tags === "lead") {
      groups["Current Leads"].push(m);
      if (m.year === "fourth") groups["Fourth Year"].push(m);
      else if (m.year === "third") groups["Third Year"].push(m);
      else if (m.year === "second") groups["Second Year"].push(m);
      else if (m.year === "first") groups["First Year"].push(m);
    } else if (m.tags === "alumni-lead") groups["Alumni Leads"].push(m);
    else if (m.year === "alumni") groups["Alumni"].push(m);
    else if (m.year === "fourth") groups["Fourth Year"].push(m);
    else if (m.year === "third") groups["Third Year"].push(m);
    else if (m.year === "second") groups["Second Year"].push(m);
    else if (m.year === "first") groups["First Year"].push(m);
  }
  return groups;
}

export default function Members(props: { members: Member[]; recruitmentOpen?: boolean }) {
  const [activeGroup, setActiveGroup] = useState<Heading>("Current Leads");
  const [members, setMembers] = useState<Member[]>(props.members);
  const { authenticated } = useAuthStore();
  const adminDialogsRef = useRef<MembersAdminDialogsHandle>(null);

  const visibleMembers = groupMembers(members)
    [activeGroup].slice()
    .sort((a, b) => {
      if (activeGroup === "Current Leads") {
        const yearDiff = (yearOrder[a.year] ?? 99) - (yearOrder[b.year] ?? 99);
        if (yearDiff !== 0) return yearDiff;
      }
      return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
    });

  return (
    <>
      <PageHeader title="Members">
        {authenticated && (
          <button onClick={() => adminDialogsRef.current?.openAdd()} className="btn btn-green">
            + Add Member
          </button>
        )}
      </PageHeader>

      <div className="wrap pb-24 pt-8 md:pt-12">
        <TabBar
          label="Member groups"
          tabs={groupTabs}
          active={activeGroup}
          onChange={setActiveGroup}
        />

        <div className="mt-10">
          {activeGroup === "First Year" && props.recruitmentOpen && <RecruitmentBanner />}
          {visibleMembers.length === 0 ? (
            <p className="text-fg-muted">No members here yet.</p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:gap-6 lg:grid-cols-4 xl:grid-cols-5">
              {visibleMembers.map((profile) => (
                <Card
                  key={profile._id}
                  name={profile.name}
                  role={profile.role}
                  company={profile.company ?? ""}
                  linkedInUrl={profile.linkedInUrl ?? ""}
                  imageUrl={profile.imageUrl ?? ""}
                  leadDesc={
                    activeGroup === "Current Leads"
                      ? (profile.leadDesc ?? "")
                      : undefined
                  }
                  isAdmin={authenticated}
                  onEdit={() => adminDialogsRef.current?.openEdit(profile)}
                  onDelete={() => adminDialogsRef.current?.setDeleteTarget(profile)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {authenticated && (<>
        <MembersAdminDialogs ref={adminDialogsRef} setMembers={setMembers} />
      </>)}
    </>
  );
}
