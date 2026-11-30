"use client";

import Link from "next/link";
import { track } from "@hellyeah/x-ray";
import SectionRow from "@/components/ui/SectionRow";

const links: {
  title: string;
  description: string;
  href: string;
  trackTarget?: string;
}[] = [
  {
    title: "Hire Us",
    description:
      "Let's discuss how we can bring your ideas to life and help your business succeed with our expertise.",
    href: "https://careers.pointblank.club",
    trackTarget: "careers",
  },
  {
    title: "Connect With Us",
    description:
      "Follow us across all our social platforms to stay updated with events, releases and community highlights.",
    href: "https://linktr.ee/pointblank_club",
    trackTarget: "linktree",
  },
  {
    title: "Read Our Blog",
    description:
      "Explore stories and experiences shared by our members on their tech journey and community adventures.",
    href: "https://blog.pointblank.club",
    trackTarget: "blog",
  },
  {
    title: "Brochure",
    description:
      "We have listed all of recent events, activities, and other stats in our brochure.",
    href: "/brochure.pdf",
  },
  {
    title: "Join Us on YouTube",
    description:
      "We upload event recaps, fun activities and vibes of mixtapes on YouTube. Check it out now!",
    href: "https://youtube.com/@pointblank_club",
    trackTarget: "youtube",
  },
  {
    title: "GitHub",
    description:
      "Meet the amazing contributors who have helped shape this project with their dedication and hard work.",
    href: "https://github.com/pointblank-club",
    trackTarget: "github",
  },
];

export default function StayConnectedSection() {
  return (
    <div id="stay-connected">
      <SectionRow title="Stay Connected">
        <ul className="grid gap-x-10 md:grid-cols-2">
          {links.map(({ title, description, href, trackTarget }) => (
            <li key={title} className="border-b border-rule">
              <Link
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={
                  trackTarget
                    ? () =>
                        track("outbound_link_clicked", {
                          target: trackTarget,
                          surface: "homepage_stay_connected",
                        })
                    : undefined
                }
                className="group block py-5"
              >
                <h3 className="title-item decoration-pbgreen decoration-[3px] underline-offset-[5px] group-hover:underline">
                  {title}
                </h3>
                <p className="mt-1.5 text-[15px] text-fg-body">{description}</p>
              </Link>
            </li>
          ))}
        </ul>
      </SectionRow>
    </div>
  );
}
