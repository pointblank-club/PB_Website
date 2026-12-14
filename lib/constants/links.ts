/** Point Blank's profiles and sites elsewhere on the web. Change a link here and every page follows. */
export const LINKS = {
  github: "https://github.com/pointblank-club",
  instagram: "https://instagram.com/pointblank_club_",
  x: "https://x.com/pointblank_club",
  linkedin: "https://linkedin.com/company/pointblank-club",
  youtube: "https://youtube.com/@pointblank_club",
  linktree: "https://linktr.ee/pointblank_club",
  blog: "https://blog.pointblank.club",
  careers: "https://careers.pointblank.club",
} as const;

/** Profiles that are the club's own, for the Organization `sameAs` in JSON-LD. */
export const SAME_AS = [LINKS.x, LINKS.instagram, LINKS.linkedin, LINKS.github, LINKS.youtube];
