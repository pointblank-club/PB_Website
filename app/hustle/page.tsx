import Hustle from "@/components/hustle/Hustle";
import type { Latest, Leaderboard } from "@/lib/db/models/hustle";
import { getHustleForPage } from "@/lib/server/pageData";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  path: "/hustle",
  title: "PB Hustle",
  description:
    "PB Hustle is Point Blank's weekly coding challenge where student developers compete, sharpen their skills, and track their progress.",
});

export default async function HustlePage() {
  const data = await getHustleForPage();
  const latest = data.latest as Latest | null;
  const leaderboard = data.leaderboard as Leaderboard | null;

  return (
    <section id="hustle">
      <Hustle latest={latest} leaderboard={leaderboard} />
    </section>
  );
}
