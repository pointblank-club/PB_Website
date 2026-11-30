import StatRow, { type Stat } from "@/components/ui/StatRow";
import { PLACEMENT_BATCH } from "@/lib/placements-data";

const stats: Stat[] = [
  {
    value: PLACEMENT_BATCH.totalOffers,
    label: "Total offers",
    caption: "across the batch",
  },
  {
    value: PLACEMENT_BATCH.companies,
    label: "Companies",
    caption: "from frontier startups to FAANG",
  },
  {
    value: PLACEMENT_BATCH.offCampusOffers,
    label: "Off-campus",
    caption: `${PLACEMENT_BATCH.onCampusOffers} on-campus, the rest hustled`,
  },
];

export default function PlacementsStats() {
  const onCampusShare =
    (PLACEMENT_BATCH.onCampusOffers / PLACEMENT_BATCH.totalOffers) * 100;

  return (
    <section id="placements-stats" className="wrap pt-14 md:pt-20">
      <StatRow stats={stats} />

      <div className="mt-8">
        <div className="flex h-3 w-full" aria-hidden>
          <div className="bg-fg-muted" style={{ width: `${onCampusShare}%` }} />
          <div className="flex-1 bg-pbgreen" />
        </div>
        <p className="mt-3 flex justify-between text-[15px] tabular-nums text-fg-body">
          <span>on-campus {PLACEMENT_BATCH.onCampusOffers}</span>
          <span>off-campus {PLACEMENT_BATCH.offCampusOffers}</span>
        </p>
      </div>
    </section>
  );
}
