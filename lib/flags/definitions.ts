
export const FLAG_KEYS = ["recruitment_open", "pbwoc_open", "pbctf_open"] as const;
export type FlagKey = (typeof FLAG_KEYS)[number];
export type Flags = Record<FlagKey, boolean>;

export const FLAG_INFO: Record<FlagKey, { label: string; description: string }> = {
  recruitment_open: {
    label: "Recruitment",
    description:
      "Homepage strip, Members page banner, navbar and footer Apply links, the /recruitment form and its API.",
  },
  pbwoc_open: {
    label: "PBWoC callout",
    description:
      "Winter of Code callout in the homepage hero. The permanent /woc navbar link is not affected.",
  },
  pbctf_open: {
    label: "PBCTF banner",
    description:
      "PBCTF banner in the homepage hero. Takes priority over the PBWoC callout when both flags are on.",
  },
};

export function isFlagKey(value: unknown): value is FlagKey {
  return typeof value === "string" && (FLAG_KEYS as readonly string[]).includes(value);
}