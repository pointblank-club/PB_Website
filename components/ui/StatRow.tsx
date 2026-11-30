export type Stat = { label: string; value: number | string; caption?: string };

/** Figures side by side between two hairlines; they stack on phones. */
export default function StatRow({ stats }: { stats: Stat[] }) {
  return (
    <dl className="grid border-y border-rule sm:auto-cols-fr sm:grid-flow-col sm:divide-x sm:divide-rule">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="border-b border-rule py-5 last:border-b-0 sm:border-b-0 sm:px-8 sm:py-7 sm:first:pl-0"
        >
          <dt className="text-[15px] text-fg-muted">{stat.label}</dt>
          <dd className="mt-1 text-5xl font-medium tabular-nums tracking-[-0.05em] md:text-7xl">
            {stat.value}
          </dd>
          {stat.caption && (
            <dd className="mt-3 text-[15px] text-fg-body">{stat.caption}</dd>
          )}
        </div>
      ))}
    </dl>
  );
}
