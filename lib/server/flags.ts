import { revalidateTag, unstable_cache } from "next/cache";
import connectDB from "@/lib/db/connection";
import FeatureFlagModel from "@/lib/db/models/featureFlags";
import {
  FLAG_KEYS,
  isFlagKey,
  type FlagKey,
  type Flags,
} from "@/lib/flags/definitions";

export { FLAG_KEYS, FLAG_INFO, isFlagKey } from "@/lib/flags/definitions";
export type { FlagKey, Flags } from "@/lib/flags/definitions";

const TAG = "feature-flags";
const SECONDS = 60;

type FlagDoc = { key?: unknown; enabled?: unknown; endsAt?: unknown };

function defaultFlags(): Flags {
  return { recruitment_open: false, pbwoc_open: false, pbctf_open: false };
}

function evaluate(docs: FlagDoc[]): Flags {
  const flags = defaultFlags();
  const now = Date.now();
  for (const doc of docs) {
    if (!isFlagKey(doc.key) || doc.enabled !== true) continue;
    if (doc.endsAt instanceof Date && doc.endsAt.getTime() <= now) continue;
    flags[doc.key] = true;
  }
  return flags;
}

const readFlags = unstable_cache(
  async (): Promise<Flags> => {
    await connectDB();
    const docs = JSON.parse(
      JSON.stringify(await FeatureFlagModel.find().lean()),
    ) as FlagDoc[];
    return evaluate(
      docs.map((doc) => ({
        ...doc,
        endsAt: typeof doc.endsAt === "string" ? new Date(doc.endsAt) : doc.endsAt,
      })),
    );
  },
  ["feature-flags"],
  { revalidate: SECONDS, tags: [TAG] },
);

export async function getFlags(): Promise<Flags> {
  try {
    return await readFlags();
  } catch (error) {
    console.error("[flags] read failed, treating every flag as off", error);
    return defaultFlags();
  }
}

export async function isFlagEnabled(key: FlagKey): Promise<boolean> {
  return (await getFlags())[key];
}

export interface FlagState {
  key: FlagKey;
  enabled: boolean;
  endsAt: string | null;
  updatedBy: string;
  updatedAt: string | null;
}

function defaultState(key: FlagKey): FlagState {
  return { key, enabled: false, endsAt: null, updatedBy: "", updatedAt: null };
}


export async function getFlagStates(): Promise<FlagState[]> {
  try {
    await connectDB();
    const docs = await FeatureFlagModel.find().lean();
    const byKey = new Map(
      (docs as { key: string }[]).map(
        (doc) => [doc.key, doc as unknown as FlagDoc & { updatedBy?: unknown; updatedAt?: unknown }],
      ),
    );
    return FLAG_KEYS.map((key) => {
      const doc = byKey.get(key);
      if (!doc) return defaultState(key);
      return {
        key,
        enabled: doc.enabled === true,
        endsAt: doc.endsAt instanceof Date ? doc.endsAt.toISOString() : null,
        updatedBy: typeof doc.updatedBy === "string" ? doc.updatedBy : "",
        updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : null,
      };
    });
  } catch (error) {
    console.error("[flags] admin read failed", error);
    return FLAG_KEYS.map(defaultState);
  }
}

export async function setFlag(
  key: FlagKey,
  input: { enabled: boolean; endsAt?: Date | null },
  updatedBy: string,
): Promise<FlagState> {
  await connectDB();
  const existing = await FeatureFlagModel.findOne({ key }).lean();
  const endsAt =
    input.endsAt === undefined
      ? ((existing?.endsAt as Date | null | undefined) ?? null)
      : input.endsAt;
  await FeatureFlagModel.findOneAndUpdate(
    { key },
    { $set: { enabled: input.enabled, endsAt, updatedBy } },
    { upsert: true, new: true },
  );
  try {
    revalidateTag(TAG, { expire: 0 });
  } catch (error) {
    console.error("[flags] cache refresh failed", error);
  }
  const states = await getFlagStates();
  return states.find((s) => s.key === key)!;
}