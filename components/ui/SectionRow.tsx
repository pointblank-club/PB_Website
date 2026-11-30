import type { ReactNode } from "react";

/** A section whose title sits in a left rail and stays put while its content scrolls. */
export default function SectionRow({
  title,
  divider = true,
  children,
}: {
  title: string;
  divider?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="wrap">
      <div
        className={`grid gap-7 py-16 md:grid-cols-[3fr_9fr] md:gap-10 md:py-24 ${divider ? "border-t border-rule" : ""}`}
      >
        <h2 className="title-section md:sticky md:top-26 md:self-start">
          {title}
        </h2>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}
