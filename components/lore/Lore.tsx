"use client";

import { useState, useRef } from "react";
import dynamic from "next/dynamic";
import { useAuthStore } from "@/lib/store/auth";
import LoreCard from "@/components/lore/LoreCard";
import PageHeader from "@/components/ui/PageHeader";
import LoreType from "@/types/lore/loreType";
import type { LoreAdminDialogsHandle } from "./LoreAdminDialogs";

const LoreAdminDialogs = dynamic(() => import("./LoreAdminDialogs"));

export default function Lore(props: { lores: LoreType[] }) {
  const [lores, setLores] = useState<LoreType[]>(props.lores);
  const { authenticated } = useAuthStore();
  const adminDialogsRef = useRef<LoreAdminDialogsHandle>(null);

  return (
    <>
      <PageHeader title="Our Lore">
        Every line of code tells a story, but our greatest tales are written
        in the adventures we share. Here are the chronicles of our coding
        club&apos;s journeys, where friendship and innovation intertwine.
      </PageHeader>

      <div className="wrap pb-24 pt-10 md:pt-16">
        {authenticated && (
          <button onClick={() => adminDialogsRef.current?.openAdd()} className="btn btn-solid mb-12">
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
              onEdit={authenticated ? () => adminDialogsRef.current?.openEdit(lore) : undefined}
              onDelete={authenticated ? () => adminDialogsRef.current?.setDeleteTarget(lore) : undefined}
            />
          ))}
        </div>
      </div>

      {authenticated && (
        <LoreAdminDialogs ref={adminDialogsRef} setLores={setLores} />
      )}
    </>
  );
}
