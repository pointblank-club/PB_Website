"use client";

import { useState, useRef } from "react";
import dynamic from "next/dynamic";
import Card from "@/components/members/MembersCard";
import PageHeader from "@/components/ui/PageHeader";
import TabBar from "@/components/ui/TabBar";
import RecruitmentBanner from "@/components/members/RecruitmentBanner";
import { useAuthStore } from "@/lib/store/auth";

const MembersAdminDialogs = dynamic(
  () => import("@/components/members/MembersAdminDialogs"),
  { ssr: false }
);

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

type MemberForm = Omit<Member, "_id">;

const blankForm: MemberForm = {
  name: "",
  role: "",
  year: "first",
  company: "",
  linkedInUrl: "",
  imageUrl: "",
  tags: undefined,
  leadDesc: "",
};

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

export default function Members(props: { members: Member[] }) {
  const [activeGroup, setActiveGroup] = useState<Heading>("Current Leads");
  const [members, setMembers] = useState<Member[]>(props.members);
  const { authenticated } = useAuthStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editMember, setEditMember] = useState<Member | null>(null);
  const [form, setForm] = useState<MemberForm>(blankForm);
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Member | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openAdd = () => {
    setEditMember(null);
    setForm(blankForm);
    setUploadError(null);
    setModalOpen(true);
  };

  const openEdit = (member: Member) => {
    setEditMember(member);
    setForm({
      name: member.name,
      role: member.role,
      year: member.year,
      company: member.company ?? "",
      linkedInUrl: member.linkedInUrl ?? "",
      imageUrl: member.imageUrl ?? "",
      tags: member.tags,
      leadDesc: member.leadDesc ?? "",
    });
    setUploadError(null);
    setModalOpen(true);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setUploading(true);

    const formData = new FormData();
    formData.append("module", "members");
    formData.append("file", file);

    try {
      const res = await fetch("/api/files", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (res.status === 201)
        setForm((prev) => ({ ...prev, imageUrl: data.url }));
      else setUploadError(data.error ?? "Upload failed");
    } catch {
      setUploadError("Network error during upload");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const clearImage = () => {
    setForm((prev) => ({ ...prev, imageUrl: "" }));
    setUploadError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload: Partial<Member> = { ...form };
      if (!payload.tags) delete payload.tags;

      if (editMember) {
        const res = await fetch(
          "/api/members",
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ ...payload, _id: editMember._id }),
          },
        );
        const data = await res.json();
        if (data.success) {
          setMembers((prev) =>
            prev.map((m) => (m._id === editMember._id ? data.member : m)),
          );
          setModalOpen(false);
        }
      } else {
        const res = await fetch(
          "/api/members",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          },
        );
        const data = await res.json();
        if (data.success) {
          setMembers((prev) => [...prev, data.member]);
          setModalOpen(false);
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/members?id=${deleteTarget._id}`,
        {
          method: "DELETE",
        },
      );
      const data = await res.json();
      if (data.success) {
        setMembers((prev) => prev.filter((m) => m._id !== deleteTarget._id));
        setDeleteTarget(null);
      }
    } finally {
      setDeleting(false);
    }
  };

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
          <button onClick={openAdd} className="btn btn-green">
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
          {activeGroup === "First Year" && <RecruitmentBanner />}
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
                  onEdit={() => openEdit(profile)}
                  onDelete={() => setDeleteTarget(profile)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {authenticated && (
        <MembersAdminDialogs
          modalOpen={modalOpen}
          setModalOpen={setModalOpen}
          editMember={editMember}
          form={form}
          setForm={setForm}
          fileInputRef={fileInputRef}
          handleFileSelect={handleFileSelect}
          clearImage={clearImage}
          uploading={uploading}
          uploadError={uploadError}
          handleSave={handleSave}
          saving={saving}
          deleteTarget={deleteTarget}
          setDeleteTarget={setDeleteTarget}
          handleDelete={handleDelete}
          deleting={deleting}
        />
      )}
    </>
  );
}
