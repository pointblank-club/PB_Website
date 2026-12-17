import Link from "next/link";
import { getHomeStats } from "@/lib/server/homeStats";

const formatter = new Intl.NumberFormat("en-IN");

export default async function HomeStats() {
  const stats = await getHomeStats();
  if (!stats) return null;
  const [merged, organisations, ...others] = stats;

  return (
    <section
      aria-label="Point Blank in numbers"
      className="bg-ink pt-6 pb-14 text-white md:pt-10 md:pb-20"
    >
      <div className="wrap">
        <Link
          href={merged.href}
          className="block max-w-[21ch] title-page decoration-pbgreen decoration-[3px] underline-offset-8 hover:underline"
        >
          {formatter.format(merged.value)} {merged.label} across{" "}
          {formatter.format(organisations.value)} {organisations.label}.
        </Link>
        <ul className="mt-9 grid grid-cols-2 gap-x-5 gap-y-4 text-[15px] text-mist sm:flex sm:flex-wrap sm:gap-x-11">
          {others.map((stat) => (
            <li key={stat.label}>
              <Link
                href={stat.href}
                className="transition-colors hover:text-white"
              >
                <strong className="mr-1 block text-[19px] font-medium tracking-[-0.02em] text-white sm:inline">
                  {formatter.format(stat.value)}
                </strong>{" "}
                {stat.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
