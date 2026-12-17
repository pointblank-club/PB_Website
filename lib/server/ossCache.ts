import "server-only";

import { revalidateTag } from "next/cache";

export const OSS_DASHBOARD_TAG = "oss-dashboard";

export function invalidateOssDashboard(): void {
  try {
    revalidateTag(OSS_DASHBOARD_TAG, { expire: 0 });
  } catch (err) {
    console.error("[OSS] cache invalidation failed", err);
  }
}
