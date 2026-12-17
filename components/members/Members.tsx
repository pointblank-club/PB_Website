"use client";

import { useState, useRef } from "react";
import Image from "next/image";
import Card from "@/components/members/MembersCard";
import PageHeader from "@/components/ui/PageHeader";
import TabBar from "@/components/ui/TabBar";
import RecruitmentBanner from "@/components/members/RecruitmentBanner";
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
import { Progress } from "@/components/ui/progress";
import { UploadCloudIcon, XIcon } from "lucide-react";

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

const TEXT_FIELDS: {
  label: string;
  key: keyof MemberForm;
  type: string;
  required?: boolean;
}[] = [
  { label: "Name", key: "name", type: "text", required: true },
  { label: "Role", key: "role", type: "text", required: true },
  { label: "LinkedIn URL", key: "linkedInUrl", type: "url" },
  { label: "Company", key: "company", type: "text" },
  { label: "Lead Description", key: "leadDesc", type: "text" },
];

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
        const res = await fetch("/api/members", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ ...payload, _id: editMember._id }),
        });
        const data = await res.json();
        if (data.success) {
          setMembers((prev) =>
            prev.map((m) => (m._id === editMember._id ? data.member : m)),
          );
          setModalOpen(false);
        }
      } else {
        const res = await fetch("/api/members", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });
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
      const res = await fetch(`/api/members?id=${deleteTarget._id}`, {
        method: "DELETE",
      });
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

      <div className="wrap pt-8 pb-24 md:pt-12">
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

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="dark max-h-[90vh] max-w-md overflow-y-auto border-pbborder bg-pbpages text-white">
          <DialogHeader>
            <DialogTitle className="text-base text-white">
              {editMember ? "Edit Member" : "Add Member"}
            </DialogTitle>
          </DialogHeader>

          <div className="flex flex-col gap-4 py-2">
            {TEXT_FIELDS.map(({ label, key, type, required }) => (
              <div key={key} className="flex flex-col gap-1.5">
                <Label className="text-xs text-pbtext">
                  {label}
                  {required && <span className="ml-0.5 text-pbgreen">*</span>}
                </Label>
                <Input
                  type={type}
                  value={(form[key] as string) ?? ""}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, [key]: e.target.value }))
                  }
                  className="h-8 border-pbborder bg-pbgray text-white placeholder:text-pbtext/50 focus-visible:border-pbgreen focus-visible:ring-pbgreen/20"
                />
              </div>
            ))}

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-pbtext">
                Year<span className="ml-0.5 text-pbgreen">*</span>
              </Label>
              <Select
                value={form.year}
                onValueChange={(v) =>
                  setForm((prev) => ({ ...prev, year: v as Member["year"] }))
                }
              >
                <SelectTrigger className="h-8 w-full border-pbborder bg-pbgray text-white focus:border-pbgreen focus:ring-pbgreen/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="dark border-pbborder bg-pbgray text-white">
                  <SelectItem value="first">First Year</SelectItem>
                  <SelectItem value="second">Second Year</SelectItem>
                  <SelectItem value="third">Third Year</SelectItem>
                  <SelectItem value="fourth">Fourth Year</SelectItem>
                  <SelectItem value="alumni">Alumni</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-pbtext">Tags</Label>
              <Select
                value={form.tags ?? "none"}
                onValueChange={(v) =>
                  setForm((prev) => ({
                    ...prev,
                    tags: v === "none" ? undefined : (v as Member["tags"]),
                  }))
                }
              >
                <SelectTrigger className="h-8 w-full border-pbborder bg-pbgray text-white focus:border-pbgreen focus:ring-pbgreen/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="dark border-pbborder bg-pbgray text-white">
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="lead">Lead (Current Leads)</SelectItem>
                  <SelectItem value="alumni-lead">Alumni Lead</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-pbtext">Profile Image</Label>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileSelect}
              />

              {form.imageUrl ? (
                <div className="group relative mx-auto aspect-square w-full max-w-32 overflow-hidden rounded-xl border border-pbborder">
                  <Image
                    src={form.imageUrl}
                    alt="Preview"
                    fill
                    style={{ objectFit: "cover" }}
                    className="rounded-xl"
                    draggable={false}
                  />
                  <button
                    type="button"
                    onClick={clearImage}
                    className="absolute top-1 right-1 rounded-full bg-black/70 p-1 opacity-0 transition-colors group-hover:opacity-100 hover:bg-black"
                  >
                    <XIcon className="h-3.5 w-3.5 text-white" />
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute inset-0 flex items-end justify-center pb-2 opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <span className="rounded-full bg-black/70 px-2 py-0.5 text-[10px] text-white">
                      Change
                    </span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-pbborder py-6 transition-colors hover:border-pbgreen disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <UploadCloudIcon className="h-6 w-6 text-pbtext" />
                  <span className="text-xs text-pbtext">
                    {uploading ? "Uploading…" : "Click to upload image"}
                  </span>
                  <span className="text-[10px] text-pbtext/50">
                    PNG, JPG, WEBP — max 10 MB
                  </span>
                </button>
              )}

              {uploading && (
                <div className="flex flex-col gap-1">
                  <Progress
                    value={null}
                    className="h-1.5 animate-pulse bg-pbborder *:data-[slot=progress-indicator]:bg-pbgreen"
                  />
                  <span className="text-right text-[10px] text-pbtext/60">
                    Uploading…
                  </span>
                </div>
              )}

              {uploadError && (
                <p className="text-xs text-red-400">{uploadError}</p>
              )}
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setModalOpen(false)}
              className="flex-1 border-pbborder bg-transparent text-pbtext hover:border-white hover:text-white"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving || uploading || !form.name || !form.role}
              className="flex-1 bg-pbgreen font-medium text-black hover:bg-pbgreen/90"
            >
              {saving ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent className="dark max-w-sm border-pbborder bg-pbpages text-white">
          <DialogHeader>
            <DialogTitle className="text-base text-white">
              Delete Member
            </DialogTitle>
          </DialogHeader>

          <p className="py-2 text-sm text-pbtext">
            Are you sure you want to delete{" "}
            <span className="font-medium text-white">{deleteTarget?.name}</span>
            ? This action cannot be undone.
          </p>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              className="flex-1 border-pbborder bg-transparent text-pbtext hover:border-white hover:text-white"
            >
              Cancel
            </Button>
            <Button
              onClick={handleDelete}
              disabled={deleting}
              className="flex-1 bg-red-500 font-medium text-white hover:bg-red-600"
            >
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
