"use client";

import { useState, useRef } from "react";
import dynamic from "next/dynamic";
import { useAuthStore } from "@/lib/store/auth";
import LoreCard from "@/components/lore/LoreCard";
import PageHeader from "@/components/ui/PageHeader";
import LoreType from "@/types/lore/loreType";
import { serializeId } from "@/lib/utils";

const LoreAdminDialogs = dynamic(
  () => import("@/components/lore/LoreAdminDialogs"),
  { ssr: false }
);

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
        Every line of code tells a story, but our greatest tales are written
        in the adventures we share. Here are the chronicles of our coding
        club&apos;s journeys, where friendship and innovation intertwine.
      </PageHeader>

      <div className="wrap pb-24 pt-10 md:pt-16">
        {authenticated && (
          <button onClick={openAdd} className="btn btn-solid mb-12">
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

      {authenticated && (
        <LoreAdminDialogs
          modalOpen={modalOpen}
          setModalOpen={setModalOpen}
          editLore={editLore}
          form={form}
          setForm={setForm}
          updateStory={updateStory}
          removeStoryParagraph={removeStoryParagraph}
          addStoryParagraph={addStoryParagraph}
          fileInputRef={fileInputRef}
          handleFileSelect={handleFileSelect}
          removeImage={removeImage}
          uploading={uploading}
          uploadError={uploadError}
          handleSave={handleSave}
          isSaveDisabled={isSaveDisabled}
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
