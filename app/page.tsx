import HomeClient from "@/components/homepage/HomeClient";
import { safeJsonLd } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { SITE_NAME } from "@/lib/seo/constants";
import { socialImage } from "@/components/homepage/images";
import HeroSection from "@/components/homepage/HeroSection";
import MissionVisionSection from "@/components/homepage/MissionVisionSection";
import CommunityStories from "@/components/homepage/CommunityStories";
import HomeStats from "@/components/homepage/HomeStats";
import DomainsSection from "@/components/homepage/DomainsSection";
import ActivitiesSection from "@/components/homepage/ActivitiesSection";
import FoundingMembersSection from "@/components/homepage/FoundingMembersSection";
import StayConnectedSection from "@/components/homepage/StayConnectedSection";
import Recruitment from "@/components/ui/Recruitment";
import { getFlags } from "@/lib/server/flags";

const SITE_URL = "https://www.pointblank.club";

export const revalidate = 60;

export const metadata = buildMetadata({
  path: "/",
  absoluteTitle: SITE_NAME,
  image: {
    url: socialImage.src,
    width: socialImage.width,
    height: socialImage.height,
    alt: SITE_NAME,
  },
});


export default async function Home() {
  const flags = await getFlags();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Point Blank",
    url: SITE_URL,
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd(jsonLd),
        }}
      />
      <HomeClient />
      <div className="relative">
        {flags.recruitment_open && <Recruitment />}
        <HeroSection pbctfOpen={flags.pbctf_open} pbwocOpen={flags.pbwoc_open} />
      </div>
      <HomeStats />
      <MissionVisionSection />
      <CommunityStories />
      <DomainsSection />
      <ActivitiesSection />
      <FoundingMembersSection />
      <StayConnectedSection />
    </>
  );
}