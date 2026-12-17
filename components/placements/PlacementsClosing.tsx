import Link from "next/link";

export default function PlacementsClosing() {
  return (
    <section
      id="placements-closing"
      className="bg-ink py-16 text-white md:py-24"
    >
      <div className="wrap">
        <h2 className="max-w-[14ch] title-page">
          Hire from this list next year.
        </h2>
        <p className="mt-5 max-w-[56ch] text-mist">
          Point Blank is a student-run community of builders who don&apos;t wait
          to be hand-fed problems. Post a role on our careers portal and
          we&apos;ll get it in front of the batch.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href="https://careers.pointblank.club/"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-green"
          >
            Hire from PB
          </a>
          <Link
            href="/members"
            className="btn border border-ink-rule hover:border-white"
          >
            Meet the members
          </Link>
        </div>
        <p className="mt-12 max-w-[70ch] text-[13px] text-mist-faint">
          Data reflects offers received by the Point Blank cohort, Class of
          2026. Out of respect for individual privacy, names are not displayed.
        </p>
      </div>
    </section>
  );
}
