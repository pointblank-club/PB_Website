import Image from "next/image";
import cloudinaryLoader from "@/components/ui/cloudinaryLoader";

export type AchievementItem = {
  event: string;
  result: string;
  category: string; // "GSOC" | "LFX" | "MITACS" | "HACKATHONS" | "SIH" | "LIFT" | "ACM" | "CP" | "CTF" | "GHCI" | "CERTIFICATIONS"
  url?: string;
};

export type Member = {
  name: string;
  avatar?: string;
  achievements: AchievementItem[];
};

/** One member's line on the achievements page: who on the left, what they won on the right. */
export function AchievementCard({
  member,
  activeFilters,
  actions,
}: {
  member: Member;
  /** Empty array means ALL. Otherwise entries outside these categories are dimmed. */
  activeFilters: string[];
  actions?: React.ReactNode;
}) {
  const initials = member.name
    .split(" ")
    .map((n) => n[0])
    .join("");
  const filtering = activeFilters.length > 0;

  return (
    <article className="grid gap-3 border-t border-rule py-5 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8">
      <div className="flex items-start gap-3">
        <div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-xs bg-page-sunk text-xs font-semibold text-fg-muted">
          {member.avatar ? (
            <Image
              loader={cloudinaryLoader}
              src={member.avatar}
              alt={member.name}
              className="size-full object-cover"
              width={32}
              height={32}
              draggable={false}
              loading="lazy"
            />
          ) : (
            initials
          )}
        </div>
        <div className="min-w-0 pt-0.5">
          <h2 className="font-medium leading-snug wrap-break-word">
            {member.name}
          </h2>
          {actions}
        </div>
      </div>

      <ul className="grid gap-x-8 gap-y-1.5 text-[15px] leading-snug sm:grid-cols-2">
        {member.achievements.map((item, i) => {
          const dimmed = filtering && !activeFilters.includes(item.category);
          return (
            <li
              key={i}
              data-dimmed={dimmed || undefined}
              className={`min-w-0 wrap-break-word ${
                dimmed
                  ? "opacity-40 transition-opacity focus-within:opacity-100 hover:opacity-100"
                  : filtering
                    ? "font-medium text-fg"
                    : ""
              }`}
            >
              {/* A real <a href> so crawlers and LLM fetchers can follow it. */}
              {item.url ? (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${item.event} ${item.result} (opens official page)`}
                  className="underline decoration-rule underline-offset-4 hover:decoration-fg"
                >
                  {item.event}
                </a>
              ) : (
                item.event
              )}
              {item.result && (
                <span className="ml-2 font-normal text-fg-muted">{item.result}</span>
              )}
            </li>
          );
        })}
      </ul>
    </article>
  );
}
