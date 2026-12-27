"use client";

import { forwardRef, useImperativeHandle, useRef, useState } from "react";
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

import { type Talk } from "@/lib/db/models/talks";
import { serializeId } from "@/lib/utils";

type TalkForm = {
  title: string;
  description: string;
  images: string[];
  type: "conference" | "talks" | "other";
  name: string;
  date: string;
  speakers: string;
  speakerLinkedins?: string;
  link?: string;
};

const blankForm: TalkForm = {
  title: "",
  description: "",
  images: [],
  type: "conference",
  name: "",
  date: "",
  speakers: "",
  speakerLinkedins: "",
  link: "",
};

const TEXT_FIELDS: {
  label: string;
  key: keyof TalkForm;
  type: string;
  required?: boolean;
}[] = [
    { label: "Title", key: "title", type: "text", required: true },
    { label: "Description", key: "description", type: "text", required: true },
    { label: "Venue / Event Name", key: "name", type: "text", required: true },
    { label: "Speakers (Comma separated)", key: "speakers", type: "text", required: true },
    { label: "Speaker LinkedIns (Comma separated)", key: "speakerLinkedins", type: "text", required: false },
    { label: "Date", key: "date", type: "date", required: true },
    { label: "Link (Optional)", key: "link", type: "text", required: false },
  ];

export type TalksAdminDialogsHandle = {
  openAdd: () => void;
  openEdit: (talk: Talk) => void;
  setDeleteTarget: (talk: Talk | null) => void;
};

const TalksAdminDialogs = forwardRef<
  TalksAdminDialogsHandle,
  { setTalks: React.Dispatch<React.SetStateAction<Talk[]>> }
>(function TalksAdminDialogs({ setTalks }, ref) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editTalk, setEditTalk] = useState<Talk | null>(null);
  const [form, setForm] = useState<TalkForm>(blankForm);
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Talk | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openAdd = () => {
    setEditTalk(null);
    setForm(blankForm);
    setUploadError(null);
    setModalOpen(true);
  };

  const openEdit = (talk: Talk) => {
    setEditTalk(talk);
    setForm({
      title: talk.title,
      description: talk.description,
      images: talk.images,
      type: talk.type,
      name: talk.name,
      date: talk.date ? new Date(talk.date).toISOString().slice(0, 10) : "",
      speakers: talk.speakers,
      speakerLinkedins: talk.speakerLinkedins || "",
      link: talk.link || "",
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
    formData.append("module", "talks");
    formData.append("file", file);

    try {
      const res = await fetch("/api/files", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (res.status === 201)
        setForm((prev) => ({ ...prev, images: [...prev.images, data.url] }));
      else setUploadError(data.error ?? "Upload failed");
    } catch {
      setUploadError("Network error during upload");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const removeImage = (index: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editTalk) {
        const res = await fetch("/api/talks", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ ...form, _id: editTalk._id }),
        });
        const data = await res.json();
        if (data.success) {
          setTalks((prev) =>
            prev.map((t) =>
              t._id === editTalk._id
                ? (serializeId(data.talk) as unknown as Talk)
                : t,
            ),
          );
          setModalOpen(false);
        }
      } else {
        const res = await fetch("/api/talks", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(form),
        });
        const data = await res.json();
        if (data.success) {
          setTalks((prev) => [
            ...prev,
            serializeId(data.talk) as unknown as Talk,
          ]);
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
      const res = await fetch(`/api/talks?id=${deleteTarget._id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setTalks((prev) => prev.filter((t) => t._id !== deleteTarget._id));
        setDeleteTarget(null);
      }
    } finally {
      setDeleting(false);
    }
  };

  const isSaveDisabled =
    saving ||
    uploading ||
    !form.title ||
    !form.description ||
    !form.name ||
    !form.date ||
    !form.speakers ||
    form.images.length === 0;

  useImperativeHandle(ref, () => ({ openAdd, openEdit, setDeleteTarget }));

  return (
    <>
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="dark bg-pbpages border-pbborder text-white max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-white text-base">
              {editTalk ? "Edit Talk" : "Add Talk"}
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
                Type<span className="text-pbgreen ml-0.5">*</span>
              </Label>
              <Select
                value={form.type}
                onValueChange={(v) =>
                  setForm((prev) => ({ ...prev, type: v as Talk["type"] }))
                }
              >
                <SelectTrigger className="w-full bg-pbgray border-pbborder text-white h-8 focus:ring-pbgreen/20 focus:border-pbgreen">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="dark bg-pbgray border-pbborder text-white">
                  <SelectItem value="conference">Conference</SelectItem>
                  <SelectItem value="talks">Talk</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Images */}
            <div className="flex flex-col gap-1.5">
              <Label className="text-pbtext text-xs">
                Images<span className="text-pbgreen ml-0.5">*</span>
              </Label>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileSelect}
              />

              {form.images.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {form.images.map((url, idx) => (
                    <div
                      key={idx}
                      className="relative w-20 h-20 rounded-xl overflow-hidden border border-pbborder group"
                    >
                      <Image
                        src={url}
                        alt={`Image ${idx + 1}`}
                        fill
                        style={{ objectFit: "cover" }}
                        className="rounded-xl"
                        draggable={false}
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-black/70 hover:bg-black transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <XIcon className="h-3 w-3 text-white" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="flex flex-col items-center justify-center gap-2 w-full py-4 rounded-xl border border-dashed border-pbborder hover:border-pbgreen transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <UploadCloudIcon className="h-5 w-5 text-pbtext" />
                <span className="text-pbtext text-xs">
                  {uploading ? "Uploading…" : "Click to upload image"}
                </span>
                <span className="text-pbtext/50 text-[10px]">
                  PNG, JPG, WEBP — max 10 MB
                </span>
              </button>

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
              disabled={isSaveDisabled}
              className="bg-pbgreen text-black hover:bg-pbgreen/90 font-medium flex-1"
            >
              {saving ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent className="dark bg-pbpages border-pbborder text-white max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-white text-base">
              Delete Talk
            </DialogTitle>
          </DialogHeader>

          <p className="text-pbtext text-sm py-2">
            Are you sure you want to delete{" "}
            <span className="text-white font-medium">
              {deleteTarget?.title}
            </span>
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
});

export default TalksAdminDialogs;
