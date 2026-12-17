import Achievements from "@/components/achievements/Achievements";
import { getAchievementsForPage } from "@/lib/server/pageData";
import type { ComponentProps } from "react";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  path: "/achievements",
  title: "Achievements",
  description:
    "See the milestones and achievements of Point Blank - recognitions, wins, and accomplishments from our community.",
});
export default async function AchievementsPage() {
  const docs = (await getAchievementsForPage()) as ComponentProps<
    typeof Achievements
  >["initialDocs"];

  return <Achievements initialDocs={docs} />;
}
