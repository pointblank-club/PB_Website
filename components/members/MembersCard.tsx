import Image from "next/image";
import cloudinaryLoader from "@/components/ui/cloudinaryLoader";

interface CardProps {
  name: string;
  role: string;
  company: string;
  linkedInUrl?: string;
  imageUrl?: string;
  leadDesc?: string;
  isAdmin?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
}

export default function Card({
  name,
  role,
  company,
  linkedInUrl,
  imageUrl,
  leadDesc,
  isAdmin,
  onEdit,
  onDelete,
}: CardProps) {
  const initials = name
    .split(" ")
    .map((word) => word[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <article className="card flex h-full flex-col overflow-hidden">
      <div className="relative flex aspect-square items-center justify-center bg-page-sunk">
        {imageUrl ? (
          <Image
            loader={cloudinaryLoader}
            src={imageUrl}
            alt={name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 240px"
            className="object-cover"
            draggable={false}
          />
        ) : (
          // Until a photo is uploaded, the initials stand inside the club's bracket mark.
          <span
            aria-hidden
            className="flex items-baseline gap-1.5 text-3xl font-semibold tracking-[-0.05em] md:text-4xl"
          >
            <span className="font-mono text-pbgreen">&lt;</span>
            <span className="bg-linear-to-b from-white from-25% to-[#a3a5a4] bg-clip-text text-transparent">
              {initials}
            </span>
            <span className="font-mono text-pbgreen">&gt;</span>
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-[17px] font-medium capitalize leading-snug tracking-[-0.02em]">
          {linkedInUrl ? (
            <a
              href={linkedInUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline-offset-4 hover:underline"
            >
              {name}
            </a>
          ) : (
            name
          )}
        </h3>
        <p className="mt-1 text-[15px] leading-snug text-fg-body">
          {leadDesc || role}
        </p>
        {company && <p className="text-[15px] text-fg-muted">@{company}</p>}

        {isAdmin && (
          <div className="mt-auto flex gap-4 pt-3 text-sm">
            <button onClick={onEdit} className="cursor-pointer underline underline-offset-4">
              Edit
            </button>
            <button
              onClick={onDelete}
              className="cursor-pointer text-danger underline underline-offset-4"
            >
              Delete
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
