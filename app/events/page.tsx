import type { Metadata } from "next";
import PageHeader from "@/components/ui/PageHeader";
import { getAllEvents } from "@/lib/server/events";
import connectDB from "@/lib/db/connection";
import Events, { type Event } from "@/components/events/Events";
import { safeJsonLd } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { SITE_URL } from "@/lib/seo/constants"

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  path: "/events",
  title: "Events",
  description:
    "Discover upcoming and past events by Point Blank — workshops, hackathons, talks, and meetups for student developers and tech enthusiasts.",
});

export default async function EventsPage() {
  await connectDB();
  const rawEvents = await getAllEvents();
  const events: Event[] = JSON.parse(JSON.stringify(rawEvents));
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: events.slice(0, 10).map((event, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      item: {
        "@type": "Event",
        name: event.eventName,
        description: event.description,
        startDate: event.eventDate,
        ...(event.imageURL && { image: event.imageURL }),
        ...(event.registrationLink && { url: event.registrationLink }),
        organizer: {
          "@type": "Organization",
          name: "Point Blank",
          // Absolute on purpose: JSON-LD is raw serialized data, not part
          // of the `metadata` export, so metadataBase does NOT resolve it.
          url: SITE_URL,
        },
      },
    })),
  };
  return (
    <>
    <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd(jsonLd)}}
       />
      <PageHeader title="Events" />
      <Events events={events} />
    </>
  );
}
