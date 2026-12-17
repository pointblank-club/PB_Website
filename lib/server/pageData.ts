import "server-only";

import { revalidateTag, unstable_cache } from "next/cache";
import connectDB from "@/lib/db/connection";
import EventModel from "@/lib/db/models/events";
import MembersModel from "@/lib/db/models/members";
import AchievementsModel from "@/lib/db/models/achievements";
import Lore from "@/lib/db/models/lores";
import TalkModel from "@/lib/db/models/talks";
import { LatestModel, LeaderboardModel } from "@/lib/db/models/hustle";

export type PageDataTag =
  "events" | "members" | "achievements" | "lore" | "talks" | "hustle";

// Each pod keeps its own copy, so after an admin edit the other pods can lag by up to this long.
const SECONDS = 60;

// A failed read throws, so it is never cached; the page shows the fallback for that request only.
function cachedRead<T>(
  tag: PageDataTag,
  load: () => Promise<unknown>,
  fallback: T,
) {
  const read = unstable_cache(
    async () => {
      await connectDB();
      return JSON.parse(JSON.stringify(await load())) as T;
    },
    ["page-data", tag],
    { revalidate: SECONDS, tags: [tag] },
  );
  return async (): Promise<T> => {
    try {
      return await read();
    } catch (error) {
      console.error(`[page-data] ${tag} read failed`, error);
      return fallback;
    }
  };
}

export const getEventsForPage = cachedRead(
  "events",
  () => EventModel.find().lean(),
  [] as unknown[],
);
export const getMembersForPage = cachedRead(
  "members",
  () => MembersModel.find().lean(),
  [] as unknown[],
);
export const getAchievementsForPage = cachedRead(
  "achievements",
  () => AchievementsModel.find().lean(),
  [] as unknown[],
);
export const getLoreForPage = cachedRead(
  "lore",
  () => Lore.find().lean(),
  [] as unknown[],
);
export const getTalksForPage = cachedRead(
  "talks",
  () => TalkModel.find().lean(),
  [] as unknown[],
);
export const getHustleForPage = cachedRead(
  "hustle",
  async () => ({
    latest: await LatestModel.findOne({ name: "latest" }).lean(),
    leaderboard: await LeaderboardModel.findOne({ name: "leaderboard" }).lean(),
  }),
  { latest: null, leaderboard: null },
);

export function refreshPageData(tag: PageDataTag): void {
  try {
    revalidateTag(tag, { expire: 0 });
  } catch (error) {
    console.error(`[page-data] ${tag} refresh failed`, error);
  }
}
