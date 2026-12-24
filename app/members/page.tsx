import Members from "@/components/members/Members";
import { getMembersForPage } from "@/lib/server/pageData";
import type { ComponentProps } from "react";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/metadata";
import { isFlagEnabled } from "@/lib/server/flags";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  path: "/members",
  title: "Members",
  description:
    "Meet the members of Point Blank - the student developers, designers, and tech enthusiasts building our open source community from India.",
});

export default async function Events() {
  const members = (await getMembersForPage()) as ComponentProps<typeof Members>["members"];
  const recruitmentOpen = await isFlagEnabled("recruitment_open");

  return (
    <section id="members">
      <Members members={members} recruitmentOpen={recruitmentOpen} />
    </section>
  );
}
