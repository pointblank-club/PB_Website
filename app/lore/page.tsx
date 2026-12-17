import Lore from "@/components/lore/Lore";
import type LoreType from "@/types/lore/loreType";
import { getLoreForPage } from "@/lib/server/pageData";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  path: "/lore",
  title: "Lore",
  description:
    "Explore the stories, memories, and moments that shaped Point Blank — our journey as a student-run open source community from India.",
});

export default async function LorePage() {
  const lores = [...((await getLoreForPage()) as LoreType[])];
  lores.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <section>
      <Lore lores={lores} />
    </section>
  );
}
