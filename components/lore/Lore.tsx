"use client";

import { useState, useRef } from "react";
import Image from "next/image";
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
import { Progress } from "@/components/ui/progress";
import { PlusIcon, Trash2Icon, UploadCloudIcon, XIcon } from "lucide-react";
import LoreCard from "@/components/lore/LoreCard";
import PageHeader from "@/components/ui/PageHeader";
import type LoreType from "@/types/lore/loreType";
import { serializeId } from "@/lib/utils";

type LoreForm = {
  title: string;
  date: string;
  location: string;
  preview: string;
  story: string[];
  images: string[];
};

const blankForm: LoreForm = {
  title: "",
  date: "",
  location: "",
  preview: "",
  story: [""],
  images: [],
};

const TEXT_FIELDS: {
  label: string;
  key: keyof LoreForm;
  type: string;
  required?: boolean;
}[] = [
  { label: "Title", key: "title", type: "text", required: true },
  { label: "Location", key: "location", type: "text", required: true },
  { label: "Date", key: "date", type: "date", required: true },
  { label: "Preview", key: "preview", type: "text", required: true },
];

export default function Lore(props: { lores: LoreType[] }) {
  const [lores, setLores] = useState<LoreType[]>(props.lores);
  const { authenticated } = useAuthStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editLore, setEditLore] = useState<LoreType | null>(null);
  const [form, setForm] = useState<LoreForm>(blankForm);
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<LoreType | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openAdd = () => {
    setEditLore(null);
    setForm(blankForm);
    setUploadError(null);
    setModalOpen(true);
  };

  const openEdit = (lore: LoreType) => {
    setEditLore(lore);
    setForm({
      title: lore.title,
      date: lore.date ? new Date(lore.date).toISOString().slice(0, 10) : "",
      location: lore.location,
      preview: lore.preview,
      story: lore.story.length > 0 ? lore.story : [""],
      images: lore.images,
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
    formData.append("module", "lore");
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

  const updateStory = (index: number, value: string) => {
    setForm((prev) => {
      const story = [...prev.story];
      story[index] = value;
      return { ...prev, story };
    });
  };

  const addStoryParagraph = () => {
    setForm((prev) => ({ ...prev, story: [...prev.story, ""] }));
  };

  const removeStoryParagraph = (index: number) => {
    setForm((prev) => ({
      ...prev,
      story: prev.story.filter((_, i) => i !== index),
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    const payload = {
      ...form,
      story: form.story.filter((s) => s.trim() !== ""),
    };

    try {
      if (editLore) {
        const res = await fetch("/api/lore", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ ...payload, _id: editLore._id }),
        });
        const data = await res.json();
        if (data.success) {
          setLores((prev) =>
            prev.map((l) =>
              l._id === editLore._id
                ? (serializeId(data.lore) as unknown as LoreType)
                : l,
            ),
          );
          setModalOpen(false);
        }
      } else {
        const res = await fetch("/api/lore", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data.success) {
          setLores((prev) => [
            serializeId(data.lore) as unknown as LoreType,
            ...prev,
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
      const res = await fetch(`/api/lore?id=${deleteTarget._id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setLores((prev) => prev.filter((l) => l._id !== deleteTarget._id));
        setDeleteTarget(null);
      }
    } finally {
      setDeleting(false);
    }
  };

  const filledStory = form.story.filter((s) => s.trim() !== "");
  const isSaveDisabled =
    saving ||
    uploading ||
    !form.title ||
    !form.location ||
    !form.date ||
    !form.preview ||
    filledStory.length === 0 ||
    form.images.length === 0;

  return (
    <>
      <PageHeader title="Our Lore">
        Every line of code tells a story, but our greatest tales are written in
        the adventures we share. Here are the chronicles of our coding
        club&apos;s journeys, where friendship and innovation intertwine.
      </PageHeader>

      <div className="wrap pt-10 pb-24 md:pt-16">
        {authenticated && (
          <button onClick={openAdd} className="mb-12 btn btn-solid">
            + Add Lore
          </button>
        )}

        {lores.length === 0 && <p className="text-fg-muted">No lore found.</p>}

        <div className="space-y-14 md:space-y-20">
          {lores.map((lore, index) => (
            <LoreCard
              key={lore._id}
              {...lore}
              flip={index % 2 === 1}
              priority={index === 0}
              onEdit={authenticated ? () => openEdit(lore) : undefined}
              onDelete={authenticated ? () => setDeleteTarget(lore) : undefined}
            />
          ))}
        </div>
      </div>

      {/* Add / Edit Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="dark max-h-[90vh] max-w-lg overflow-y-auto border-pbborder bg-pbpages text-white">
          <DialogHeader>
            <DialogTitle className="text-base text-white">
              {editLore ? "Edit Lore" : "Add Lore"}
            </DialogTitle>
          </DialogHeader>

          <div className="flex flex-col gap-4 py-2">
            {/* Simple text fields */}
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

            {/* Story paragraphs */}
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-pbtext">
                Story<span className="ml-0.5 text-pbgreen">*</span>
              </Label>

              {form.story.map((paragraph, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    type="text"
                    value={paragraph}
                    placeholder={`Paragraph ${idx + 1}`}
                    onChange={(e) => updateStory(idx, e.target.value)}
                    className="h-8 flex-1 border-pbborder bg-pbgray text-white placeholder:text-pbtext/50 focus-visible:border-pbgreen focus-visible:ring-pbgreen/20"
                  />
                  {form.story.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeStoryParagraph(idx)}
                      className="rounded-full p-1 text-red-400 transition-colors hover:bg-red-500/20"
                    >
                      <Trash2Icon className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}

              <button
                type="button"
                onClick={addStoryParagraph}
                className="mt-1 flex items-center gap-1.5 self-start text-xs text-pbgreen transition-opacity hover:opacity-80"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                Add paragraph
              </button>
            </div>

            {/* Images */}
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-pbtext">
                Images<span className="ml-0.5 text-pbgreen">*</span>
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
                      className="group relative h-20 w-20 overflow-hidden rounded-xl border border-pbborder"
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
                        className="absolute top-0.5 right-0.5 rounded-full bg-black/70 p-0.5 opacity-0 transition-colors group-hover:opacity-100 hover:bg-black"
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
                className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-pbborder py-4 transition-colors hover:border-pbgreen disabled:cursor-not-allowed disabled:opacity-50"
              >
                <UploadCloudIcon className="h-5 w-5 text-pbtext" />
                <span className="text-xs text-pbtext">
                  {uploading ? "Uploading…" : "Click to upload image"}
                </span>
                <span className="text-[10px] text-pbtext/50">
                  PNG, JPG, WEBP — max 10 MB
                </span>
              </button>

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
              disabled={isSaveDisabled}
              className="flex-1 bg-pbgreen font-medium text-black hover:bg-pbgreen/90"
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
        <DialogContent className="dark max-w-sm border-pbborder bg-pbpages text-white">
          <DialogHeader>
            <DialogTitle className="text-base text-white">
              Delete Lore
            </DialogTitle>
          </DialogHeader>

          <p className="py-2 text-sm text-pbtext">
            Are you sure you want to delete{" "}
            <span className="font-medium text-white">
              {deleteTarget?.title}
            </span>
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
