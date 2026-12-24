"use client";

import Link from "next/link";
import Image from "next/image";
import { SITE_LOGO_URL } from "@/lib/seo/constants";
import { track } from "@hellyeah/x-ray";
import { LINKS } from "@/lib/constants/links";

type FooterLink = { name: string; href: string; trackTarget?: string };

const groups: { title: string; surface: string; links: FooterLink[] }[] = [
  {
    title: "Community",
    surface: "footer_nav",
    links: [
      { name: "Members", href: "/members" },
      { name: "Events", href: "/events" },
      { name: "Lore", href: "/lore" },
      { name: "Talks", href: "/talks" },
    ],
  },
  {
    title: "Work",
    surface: "footer_nav",
    links: [
      { name: "OSS", href: "/oss" },
      { name: "Achievements", href: "/achievements" },
      { name: "Placements", href: "/placements" },
      { name: "Hustle Results", href: "/hustle" },
    ],
  },
  {
    title: "Elsewhere",
    surface: "footer_nav",
    links: [
      { name: "Blog", href: LINKS.blog, trackTarget: "blog" },
      { name: "GitHub", href: LINKS.github },
    ],
  },
  {
    title: "Social",
    surface: "footer_socials",
    links: [
      { name: "Instagram", href: LINKS.instagram, trackTarget: "instagram" },
      { name: "X", href: LINKS.x, trackTarget: "twitter" },
      { name: "LinkedIn", href: LINKS.linkedin, trackTarget: "linkedin" },
    ],
  },
];

export default function Footer({ recruitmentOpen = false }: { recruitmentOpen?: boolean }) {
  return (
    <footer className="border-t border-ink-rule bg-ink pb-8 pt-16 text-white">
      <div className="wrap grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-[4fr_repeat(4,2fr)] md:gap-x-10">
        <div className="col-span-2 md:col-span-1">
          <Link href="/">
            <Image
              src={SITE_LOGO_URL}
              unoptimized
              alt="Logo - Point Blank"
              width={164}
              height={42}
              draggable={false}
            />
          </Link>
          <p className="mt-5 max-w-[32ch] text-[15px] text-mist">
            Student run Open Source Community from India
          </p>
          {recruitmentOpen && (
            <Link href="/recruitment" className="btn btn-green mt-6">
              Apply to join
            </Link>
          )}
        </div>

        {groups.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h2 className="mb-3 text-sm text-mist-faint">{group.title}</h2>
            {group.links.map((link) => {
              const external = !link.href.startsWith("/");
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  target={external ? "_blank" : undefined}
                  rel={external ? "noopener noreferrer" : undefined}
                  onClick={
                    link.trackTarget
                      ? () =>
                          track("outbound_link_clicked", {
                            target: link.trackTarget as string,
                            surface: group.surface,
                          })
                      : undefined
                  }
                  className="block py-1.5 text-[15px] transition-colors hover:text-pbgreen"
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>
        ))}
      </div>

      <p className="wrap mt-16 text-[13px] text-mist-faint">
        © 2026 Point Blank. All Rights Reserved
      </p>
    </footer>
  );
}
