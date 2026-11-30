import EventCard from "@/components/events/EventCard";

export interface EventItem {
  title: string;
  description: string;
  image?: string;
  date: string;
  location: string;
  registrationLink: string;
}

export interface EventItemWithId extends EventItem {
  _id?: string;
}

interface EventsSectionProps {
  title: string;
  events: EventItemWithId[];
  isAdmin?: boolean;
  onEdit?: (event: EventItemWithId) => void;
  onDelete?: (event: EventItemWithId) => void;
}

export default function EventsSection({
  title,
  events,
  isAdmin,
  onEdit,
  onDelete,
}: EventsSectionProps) {
  return (
    <section className="wrap py-12 md:py-16">
      <h2 className="title-section mb-8">{title}</h2>
      <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((ev, i) => (
          <EventCard
            key={`${title}-${i}`}
            title={ev.title}
            description={ev.description}
            image={ev.image}
            date={ev.date}
            location={ev.location}
            registrationLink={ev.registrationLink}
            isAdmin={isAdmin}
            onEdit={() => onEdit?.(ev)}
            onDelete={() => onDelete?.(ev)}
          />
        ))}
      </div>
    </section>
  );
}
