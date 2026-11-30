import PageHeader from "@/components/ui/PageHeader";
import type { DashboardStats } from "@/components/oss/types";

const formatter = new Intl.NumberFormat("en-IN");

export default function OssHero({ stats }: { stats: DashboardStats }) {
  const figures = [
    { value: stats.totalMergedPRs, label: "pull requests merged" },
    { value: stats.totalOrganizations, label: "organisations" },
    { value: stats.totalContributors, label: "contributors" },
  ];

  return (
    <PageHeader title="Our Open Source Footprint">
      <p>
        Every merged pull request from a Point Blank member, in one place. From
        first-year first PRs to alumni still shipping years later, it all
        counts, and it all lives here.
      </p>
      <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-3 text-[15px]">
        {figures.map(({ value, label }) => (
          <div key={label} className="flex items-baseline gap-2">
            <dd className="text-2xl font-medium tabular-nums tracking-[-0.03em] text-white">
              {formatter.format(value)}
            </dd>
            <dt>{label}</dt>
          </div>
        ))}
      </dl>
    </PageHeader>
  );
}
