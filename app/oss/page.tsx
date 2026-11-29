import type { Metadata } from "next";
import OssDashboard from "@/components/oss/OssDashboard";
import { buildMetadata } from "@/lib/seo/metadata";
import { getOssDashboardData } from "@/lib/server/ossDashboard";
import type { DashboardData } from "@/lib/oss/normalize";

export const metadata: Metadata = buildMetadata({
  path: "/oss",
  title: "OSS",
  description:
    "Open source contributions and merged pull requests of Point Blank members.",
});

export default async function OssPage() {
  let data: DashboardData | null = null;
  try {
    data = await getOssDashboardData();
  } catch (err) {
    console.error("[OSS] failed to load dashboard data", err);
  }

  return (
    <section className="w-full" id="oss">
      <OssDashboard data={data} />
    </section>
  );
}