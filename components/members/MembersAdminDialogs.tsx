"use client";

import type { ChangeEvent, Dispatch, RefObject, SetStateAction } from "react";
import Image from "next/image";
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

export default function MembersAdminDialogs({
  modalOpen,
  setModalOpen,
  editMember,
  form,
  setForm,
  fileInputRef,
  handleFileSelect,
  clearImage,
  uploading,
  uploadError,
  handleSave,
  saving,
  deleteTarget,
  setDeleteTarget,
  handleDelete,
  deleting,
}: {
  modalOpen: boolean;
  setModalOpen: (open: boolean) => void;
  editMember: Member | null;
  form: MemberForm;
  setForm: Dispatch<SetStateAction<MemberForm>>;
  fileInputRef: RefObject<HTMLInputElement | null>;
  handleFileSelect: (e: ChangeEvent<HTMLInputElement>) => void;
  clearImage: () => void;
  uploading: boolean;
  uploadError: string | null;
  handleSave: () => void;
  saving: boolean;
  deleteTarget: Member | null;
  setDeleteTarget: (target: Member | null) => void;
  handleDelete: () => void;
  deleting: boolean;
}) {
  return (
    <>
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="dark bg-pbpages border-pbborder text-white max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-white text-base">
              {editMember ? "Edit Member" : "Add Member"}
            </DialogTitle>
          </DialogHeader>

          <div className="flex flex-col gap-4 py-2">
            {TEXT_FIELDS.map(({ label, key, type, required }) => (
              <div key={key} className="flex flex-col gap-1.5">
                <Label className="text-pbtext text-xs">
                  {label}
                  {required && <span className="text-pbgreen ml-0.5">*</span>}
                </Label>
                <Input
                  type={type}
                  value={(form[key] as string) ?? ""}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, [key]: e.target.value }))
                  }
                  className="bg-pbgray border-pbborder text-white placeholder:text-pbtext/50 focus-visible:border-pbgreen focus-visible:ring-pbgreen/20 h-8"
                />
              </div>
            ))}

            <div className="flex flex-col gap-1.5">
              <Label className="text-pbtext text-xs">
                Year<span className="text-pbgreen ml-0.5">*</span>
              </Label>
              <Select
                value={form.year}
                onValueChange={(v) =>
                  setForm((prev) => ({ ...prev, year: v as Member["year"] }))
                }
              >
                <SelectTrigger className="w-full bg-pbgray border-pbborder text-white h-8 focus:ring-pbgreen/20 focus:border-pbgreen">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="dark bg-pbgray border-pbborder text-white">
                  <SelectItem value="first">First Year</SelectItem>
                  <SelectItem value="second">Second Year</SelectItem>
                  <SelectItem value="third">Third Year</SelectItem>
                  <SelectItem value="fourth">Fourth Year</SelectItem>
                  <SelectItem value="alumni">Alumni</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-pbtext text-xs">Tags</Label>
              <Select
                value={form.tags ?? "none"}
                onValueChange={(v) =>
                  setForm((prev) => ({
                    ...prev,
                    tags: v === "none" ? undefined : (v as Member["tags"]),
                  }))
                }
              >
                <SelectTrigger className="w-full bg-pbgray border-pbborder text-white h-8 focus:ring-pbgreen/20 focus:border-pbgreen">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="dark bg-pbgray border-pbborder text-white">
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="lead">Lead (Current Leads)</SelectItem>
                  <SelectItem value="alumni-lead">Alumni Lead</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-pbtext text-xs">Profile Image</Label>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileSelect}
              />

              {form.imageUrl ? (
                <div className="relative w-full aspect-square max-w-32 mx-auto rounded-xl overflow-hidden border border-pbborder group">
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
                    className="absolute top-1 right-1 p-1 rounded-full bg-black/70 hover:bg-black transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <XIcon className="h-3.5 w-3.5 text-white" />
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute inset-0 flex items-end justify-center pb-2 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <span className="text-[10px] text-white bg-black/70 px-2 py-0.5 rounded-full">
                      Change
                    </span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="flex flex-col items-center justify-center gap-2 w-full py-6 rounded-xl border border-dashed border-pbborder hover:border-pbgreen transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <UploadCloudIcon className="h-6 w-6 text-pbtext" />
                  <span className="text-pbtext text-xs">
                    {uploading ? "Uploading…" : "Click to upload image"}
                  </span>
                  <span className="text-pbtext/50 text-[10px]">
                    PNG, JPG, WEBP — max 10 MB
                  </span>
                </button>
              )}

              {uploading && (
                <div className="flex flex-col gap-1">
                  <Progress
                    value={null}
                    className="h-1.5 bg-pbborder *:data-[slot=progress-indicator]:bg-pbgreen animate-pulse"
                  />
                  <span className="text-pbtext/60 text-[10px] text-right">
                    Uploading…
                  </span>
                </div>
              )}

              {uploadError && (
                <p className="text-red-400 text-xs">{uploadError}</p>
              )}
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setModalOpen(false)}
              className="border-pbborder text-pbtext hover:text-white hover:border-white bg-transparent flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving || uploading || !form.name || !form.role}
              className="bg-pbgreen text-black hover:bg-pbgreen/90 font-medium flex-1"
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
        <DialogContent className="dark bg-pbpages border-pbborder text-white max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-white text-base">
              Delete Member
            </DialogTitle>
          </DialogHeader>

          <p className="text-pbtext text-sm py-2">
            Are you sure you want to delete{" "}
            <span className="text-white font-medium">{deleteTarget?.name}</span>
            ? This action cannot be undone.
          </p>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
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
    </>
  );
}
