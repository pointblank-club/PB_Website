import PageHeader from "@/components/ui/PageHeader";
import { PLACEMENT_BATCH } from "@/lib/placements-data";

export default function PlacementsHero() {
  const offCampusPct = Math.round(
    (PLACEMENT_BATCH.offCampusOffers / PLACEMENT_BATCH.totalOffers) * 100,
  );

  return (
    <PageHeader title="We don't wait for campus.">
      Batch of {PLACEMENT_BATCH.year} Placements. {PLACEMENT_BATCH.totalOffers}{" "}
      offers across {PLACEMENT_BATCH.companies} companies. {offCampusPct}%
      off-campus. Built on curiosity, Not on luck.
    </PageHeader>
  );
}
