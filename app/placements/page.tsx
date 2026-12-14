import type { Metadata } from "next";
import PlacementsHero from "@/components/placements/PlacementsHero";
import PlacementsStats from "@/components/placements/PlacementsStats";
import CompanyGrid from "@/components/placements/CompanyGrid";
import PlacementsClosing from "@/components/placements/PlacementsClosing";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  path: "/placements",
  title: "Placements",
  description:
    "Class of 2026 placements at Point Blank — 32 offers across 26 companies, 75% off-campus.",
});

export default function PlacementsPage() {
  return (
    <main>
      <PlacementsHero />
      <PlacementsStats />
      <CompanyGrid />
      <PlacementsClosing />
    </main>
  );
}
