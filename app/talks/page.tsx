import Talks from "@/components/talks/Talks";
import { getTalksForPage } from "@/lib/server/pageData";
import type { ComponentProps } from "react";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  path: "/talks",
  title: "Talks",
  description:
    "Explore tech talks by Point Blank - sessions on software development, open source, and emerging technologies delivered by our community.",
});

export default async function TalksPage() {
  const talks = (await getTalksForPage()) as ComponentProps<
    typeof Talks
  >["talks"];

  return (
    <section id="talks">
      <Talks talks={talks} />
    </section>
  );
}
