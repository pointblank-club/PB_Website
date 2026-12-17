"use client";

import { useState } from "react";
import type { ContributionPlatform } from "@/components/oss/types";

function initialsFor(name: string) {
  return name
    .split(" ")
    .map((word) => word[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function OssAvatar({
  login,
  name,
  platform,
  avatarUrl,
  size = 32,
  className = "",
}: {
  login?: string;
  name: string;
  platform?: ContributionPlatform;
  /** Explicit avatar URL, used as-is when provided (e.g. org avatars from the API). */
  avatarUrl?: string;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  // GitLab returns group avatars as a path on gitlab.com.
  const absoluteAvatarUrl = avatarUrl?.startsWith("/")
    ? `https://gitlab.com${avatarUrl}`
    : avatarUrl;
  const src =
    absoluteAvatarUrl ||
    (login && platform !== "gitlab"
      ? `https://avatars.githubusercontent.com/${login}?size=${size * 2}`
      : undefined);
  const canLoadAvatar = Boolean(src) && !failed;

  if (!canLoadAvatar) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center rounded-xs bg-page-sunk font-semibold text-fg-muted ${className}`}
        style={{
          width: size,
          height: size,
          fontSize: Math.max(9, size * 0.34),
        }}
      >
        {initialsFor(name)}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={`${name}'s avatar`}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`shrink-0 rounded-xs bg-white object-cover ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
