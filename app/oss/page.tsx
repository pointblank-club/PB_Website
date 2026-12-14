import type { Metadata } from "next";
import OssDashboard from "@/components/oss/OssDashboard";
import { buildMetadata } from "@/lib/seo/metadata";
import { getOssDashboardData } from "@/lib/server/ossDashboard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  path: "/oss",
  title: "OSS",
  description:
    "Open source contributions and merged pull requests of Point Blank members.",
});

export default async function OssPage() {
  const data = await getOssDashboardData();

  return (
    <section id="oss">
      <OssDashboard data={data} />
    </section>
  );
}
