import type { ReactNode } from "react";

/** The ink band that opens every inner page, directly under the navbar. */
export default function PageHeader({
  title,
  children,
}: {
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="bg-ink text-white">
      <div className="wrap pt-14 pb-12 md:pt-20 md:pb-16">
        <h1 className="max-w-[24ch] title-page">{title}</h1>
        {children && (
          <div className="mt-5 max-w-[58ch] text-[17px] leading-relaxed text-mist">
            {children}
          </div>
        )}
      </div>
    </header>
  );
}
