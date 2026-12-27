"use client";

import React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useLoadingStore } from "@/lib/store/loading";
import { SITE_LOGO_URL } from "@/lib/seo/constants";
import { useAuthStore } from "@/lib/store/auth";
import { LINKS } from "@/lib/constants/links";

const AdminSidebar = dynamic(() => import("@/components/ui/AdminSidebar"), {
  ssr: false,
});

// `zone` marks a link to another app served under this domain, such as PBWoC at /woc.
// It gets a plain anchor: a client-side navigation would look for the page in this app.
const pages: { name: string; href: string; ext?: boolean; zone?: boolean }[] = [
  { name: "WoC", href: "/woc", zone: true },
  { name: "Events", href: "/events" },
  { name: "OSS", href: "/oss" },
  { name: "Members", href: "/members" },
  { name: "Achievements", href: "/achievements" },
  { name: "Placements", href: "/placements" },
  { name: "Lore", href: "/lore" },
  { name: "Talks", href: "/talks" },
  { name: "Hustle", href: "/hustle" },
  { name: "GitHub", href: LINKS.github, ext: true },
];

export default function Navbar({ recruitmentOpen = false }: { recruitmentOpen?: boolean }) {
  const pathname = usePathname();
  const { authenticated, email, name } = useAuthStore();
  const setLoading = useLoadingStore((s) => s.setLoading);
  const [isOpen, setIsOpen] = React.useState(false);
  const [isAdminOpen, setIsAdminOpen] = React.useState(false);
  const prevPathnameRef = React.useRef(pathname);

  React.useLayoutEffect(() => {
    if (pathname === "/" && prevPathnameRef.current !== "/") setLoading(true);
    prevPathnameRef.current = pathname;
  }, [pathname, setLoading]);

  React.useEffect(() => {
    if (!isOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isOpen]);

  const adminButton = authenticated && (
    <button
      onClick={() => setIsAdminOpen(true)}
      title={email ?? undefined}
      aria-label="Admin panel"
      className="cursor-pointer text-sm text-mist hover:text-white"
    >
      {name?.split(" ")[0] ?? "Admin"}
    </button>
  );

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-ink-rule bg-ink text-white">
        <div className="wrap flex h-16 items-center gap-8">
          <Link href="/" onClick={() => setIsOpen(false)}>
            <Image
              src={SITE_LOGO_URL}
              unoptimized
              alt="Logo - Point Blank"
              width={140}
              height={36}
              draggable={false}
              loading="eager"
            />
          </Link>

          <nav
            aria-label="Main"
            className="ml-auto hidden items-center gap-6 text-[14.5px] text-mist xl:flex"
          >
            {pages.map((page) => {
              const Item = page.zone ? "a" : Link;
              return (
              <Item
                key={page.name}
                href={page.href}
                target={page.ext ? "_blank" : undefined}
                rel={page.ext ? "noopener noreferrer" : undefined}
                aria-current={pathname === page.href ? "page" : undefined}
                className="relative py-5 transition-colors hover:text-white aria-[current=page]:text-white aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:-bottom-px aria-[current=page]:after:h-0.5 aria-[current=page]:after:bg-pbgreen"
              >
                {page.name}
              </Item>
              );
            })}
          </nav>

          {recruitmentOpen && (
            <div className="hidden items-center gap-6 xl:flex">
              {adminButton}
              <Link href="/recruitment" className="btn btn-green">
                Apply
              </Link>
            </div>
          )}

          <div className="ml-auto flex items-center gap-5 xl:hidden">
            {adminButton}
            <button
              onClick={() => setIsOpen(!isOpen)}
              aria-expanded={isOpen}
              aria-controls="main-navigation-menu"
              className="cursor-pointer py-2 text-[15px] font-medium"
            >
              {isOpen ? "Close" : "Menu"}
            </button>
          </div>
        </div>

        <nav
          id="main-navigation-menu"
          aria-label="Main"
          hidden={!isOpen}
          className="absolute inset-x-0 top-16 h-[calc(100dvh-4rem)] overflow-y-auto bg-ink px-5 pb-8 pt-2 xl:hidden"
        >
          {pages.map((page) => {
            const Item = page.zone ? "a" : Link;
            return (
            <Item
              key={page.name}
              href={page.href}
              target={page.ext ? "_blank" : undefined}
              rel={page.ext ? "noopener noreferrer" : undefined}
              aria-current={pathname === page.href ? "page" : undefined}
              onClick={() => setIsOpen(false)}
              className="block border-b border-ink-rule py-3.5 text-2xl font-medium tracking-[-0.03em] aria-[current=page]:text-pbgreen"
            >
              {page.name}
            </Item>
            );
          })}
          {recruitmentOpen && (
            <Link
              href="/recruitment"
              onClick={() => setIsOpen(false)}
              className="btn btn-green mt-7"
            >
              Apply to join
            </Link>
          )}
        </nav>
      </header>

      {authenticated && (
        <AdminSidebar
          isOpen={isAdminOpen}
          onClose={() => setIsAdminOpen(false)}
          name={name}
          email={email}
        />
      )}
    </>
  );
}
