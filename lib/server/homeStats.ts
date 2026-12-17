import "server-only";

import { unstable_cache } from "next/cache";
import connectDB from "@/lib/db/connection";
import { getAllAchievements } from "@/lib/server/achievements";
import { getGlobalStats } from "@/lib/server/contributionsV2";
import { PLACEMENT_BATCH } from "@/lib/placements-data";

export type HomeStat = { value: number; label: string; href: string };

async function loadHomeStats(): Promise<HomeStat[] | null> {
  try {
    await connectDB();
    const [oss, achievements] = await Promise.all([
      getGlobalStats(),
      getAllAchievements(),
    ]);
    if (oss.totalMergedPRs === 0) return null;

    // Same sums as the summary row on /achievements.
    const count = (category: "GSoC" | "LFX" | "Hackathons" | "SIH") =>
      achievements.reduce(
        (sum, doc) => sum + (doc.achivements?.[category]?.length ?? 0),
        0,
      );

    return [
      {
        value: oss.totalMergedPRs,
        label: "pull requests merged",
        href: "/oss",
      },
      {
        value: oss.totalOrganizations,
        label: "open source organisations",
        href: "/oss",
      },
      { value: count("GSoC"), label: "GSoC selections", href: "/achievements" },
      { value: count("LFX"), label: "LFX mentorships", href: "/achievements" },
      {
        value: count("Hackathons") + count("SIH"),
        label: "hackathon wins",
        href: "/achievements",
      },
      {
        value: PLACEMENT_BATCH.totalOffers,
        label: `offers, batch of ${PLACEMENT_BATCH.year}`,
        href: "/placements",
      },
    ];
  } catch (error) {
    console.error("Error loading home stats:", error);
    return null;
  }
}

/** Headline figures for the home page, or null when the database is unreachable. */
export const getHomeStats = unstable_cache(loadHomeStats, ["home-stats"], {
  revalidate: 3600,
});
