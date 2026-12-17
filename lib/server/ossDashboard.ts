import "server-only";

import { unstable_cache } from "next/cache";
import { ensureOrgTagCache } from "@/lib/data/orgs";
import {
  getGlobalStats,
  getOrgBreakdown,
  getContributorStats,
} from "@/lib/server/contributionsV2";
import {
  normalizeDashboardData,
  type DashboardData,
} from "@/lib/oss/normalize";
import { OSS_DASHBOARD_TAG } from "@/lib/server/ossCache";

export const getOssDashboardData = unstable_cache(
  async (): Promise<DashboardData> => {
    await ensureOrgTagCache(); // getOrgBreakdown() needs the tag cache

    const [stats, orgs, contributors] = await Promise.all([
      getGlobalStats(),
      getOrgBreakdown(),
      getContributorStats(),
    ]);

    return normalizeDashboardData({
      stats,
      orgs: { data: orgs },
      contributors: { data: contributors },
    });
  },
  ["oss-dashboard-data"],
  { revalidate: 3600, tags: [OSS_DASHBOARD_TAG] },
);
