# Content style

How we write the words on pointblank.club. Keep it short; most of this is already how the site reads.

## Name and voice

- The club is **Point Blank**: two words, both capitalised. Not "PointBlank", not "PB" in body copy. "PB" is fine inside a proper name such as PB Hustle or PBCTF.
- Write to the reader as "you" and about the club as "we".
- Plain and direct. Short sentences. No hype words ("revolutionary", "world-class"); let numbers and results speak.
- Headings in sentence case ("Stay connected"), except proper names and existing page titles.

## Spelling and numbers

- Indian English for prose: "organisation", "programme", "colour". Code identifiers keep their existing spelling.
- Numbers through `Intl.NumberFormat("en-IN")`, so 150000 reads 1,50,000. Money as ₹4.5 lakh; give USD only when the source amount is in dollars.
- Spell out one to nine in prose; digits for 10 and up, and always in stats.

## Dates and times

- Dates as `31 January 2026`, short form `31 Jan 2026`, month and year as `January 2026`. Use `toLocaleDateString("en-GB", …)` or `Intl.DateTimeFormat("en-GB", …)`, never hand-built strings.
- Times in IST, written `6:30 pm IST`.

## Links and names

- External profiles and sites come from `lib/constants/links.ts`; site name and descriptions from `lib/seo/constants.ts`. Do not paste a URL that is already there.
- Every image needs `alt` text that says what it shows; decorative images take `alt=""`.
- Link text says where it goes ("Read the brochure"), never "click here".

## Before you merge

- `pnpm run lint` and `pnpm run spell` pass. If cspell flags a real name or term, add it to `cspell.json` rather than misspelling around it.
- New pages use `buildMetadata` from `lib/seo/metadata.ts` so they get their own title, description and canonical URL.
