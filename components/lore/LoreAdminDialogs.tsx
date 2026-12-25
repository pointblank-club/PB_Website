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
import { Progress } from "@/components/ui/progress";
import { PlusIcon, Trash2Icon, UploadCloudIcon, XIcon } from "lucide-react";
import type LoreType from "@/types/lore/loreType";

type LoreForm = {
  title: string;
  date: string;
  location: string;
  preview: string;
  story: string[];
  images: string[];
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

export default function LoreAdminDialogs({
  modalOpen,
  setModalOpen,
  editLore,
  form,
  setForm,
  updateStory,
  removeStoryParagraph,
  addStoryParagraph,
  fileInputRef,
  handleFileSelect,
  removeImage,
  uploading,
  uploadError,
  handleSave,
  isSaveDisabled,
  saving,
  deleteTarget,
  setDeleteTarget,
  handleDelete,
  deleting,
}: {
  modalOpen: boolean;
  setModalOpen: (open: boolean) => void;
  editLore: LoreType | null;
  form: LoreForm;
  setForm: Dispatch<SetStateAction<LoreForm>>;
  updateStory: (idx: number, value: string) => void;
  removeStoryParagraph: (idx: number) => void;
  addStoryParagraph: () => void;
  fileInputRef: RefObject<HTMLInputElement | null>;
  handleFileSelect: (e: ChangeEvent<HTMLInputElement>) => void;
  removeImage: (idx: number) => void;
  uploading: boolean;
  uploadError: string | null;
  handleSave: () => void;
  isSaveDisabled: boolean;
  saving: boolean;
  deleteTarget: LoreType | null;
  setDeleteTarget: (target: LoreType | null) => void;
  handleDelete: () => void;
  deleting: boolean;
}) {
  return (
    <>
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="dark bg-pbpages border-pbborder text-white max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-white text-base">
              {editLore ? "Edit Lore" : "Add Lore"}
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
                Story<span className="text-pbgreen ml-0.5">*</span>
              </Label>

              {form.story.map((paragraph, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    type="text"
                    value={paragraph}
                    placeholder={`Paragraph ${idx + 1}`}
                    onChange={(e) => updateStory(idx, e.target.value)}
                    className="bg-pbgray border-pbborder text-white placeholder:text-pbtext/50 focus-visible:border-pbgreen focus-visible:ring-pbgreen/20 h-8 flex-1"
                  />
                  {form.story.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeStoryParagraph(idx)}
                      className="p-1 rounded-full hover:bg-red-500/20 text-red-400 transition-colors"
                    >
                      <Trash2Icon className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}

              <button
                type="button"
                onClick={addStoryParagraph}
                className="flex items-center gap-1.5 text-pbgreen text-xs hover:opacity-80 transition-opacity mt-1 self-start"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                Add paragraph
              </button>
            </div>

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

      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent className="dark bg-pbpages border-pbborder text-white max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-white text-base">
              Delete Lore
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
}
