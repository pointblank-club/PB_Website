# Contributing

Thanks for helping build the Point Blank website. This guide covers how to get a change merged, and why each automated check exists. Read it once before your first PR; the checks link back here when they fail.

## Setup

You need Node.js 24 and pnpm (run `corepack enable` once and pnpm comes with Node).

```bash
pnpm install
cp .env.sample .env.local   # fill in what you need; most pages work without a database
pnpm dev                    # http://localhost:3000
```

## Before you start

- **Open or pick an issue first.** For anything bigger than a typo, agree on the approach in the issue before writing code. A PR that solves the wrong problem is wasted work for everyone.
- **One PR does one thing.** A bug fix plus a refactor plus a new feature is three PRs.
- **Branch from `staging`** and keep your branch up to date by rebasing, not merging: `git pull --rebase origin staging`. PRs with merge commits are rejected.

## Run the checks before you push

```bash
pnpm check
```

This runs the same checks as CI, so a green `pnpm check` means a green PR. Each one on its own:

| Command             | What it catches                                                                             | How to fix it                                                  |
| ------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `pnpm format:check` | Formatting that differs from Prettier, including Tailwind class order                       | `pnpm format`                                                  |
| `pnpm lint`         | Bugs ESLint can prove: unhandled promises, unsafe `any`, dead branches, needless complexity | Read the rule name in the message and fix the code (see below) |
| `pnpm typecheck`    | TypeScript errors                                                                           | Fix the types; do not cast them away with `as`                 |
| `pnpm knip`         | Files, exports and packages nothing uses                                                    | Delete them                                                    |
| `pnpm depcruise`    | Imports that cross a boundary, like a component importing a database model                  | The message says where the code belongs                        |
| `pnpm spell`        | Typos in site copy                                                                          | Fix the word, or add a real name to `cspell.json`              |
| `pnpm test`         | Unit tests in `tests/unit/`                                                                 | Fix the code, or the test if the behaviour changed on purpose  |
| `pnpm test:e2e`     | Browser tests in `tests/e2e/` (needs `pnpm build` first)                                    | Run one file with `pnpm exec playwright test tests/e2e/<file>` |

A pre-commit hook formats and lints the files you staged, so most problems are fixed before they reach a commit.

### Fixing lint errors, not hiding them

When ESLint complains, it is usually right. Look up the rule (the name at the end of the message, such as `@typescript-eslint/no-floating-promises`) and understand it before changing anything.

- Do not add `// eslint-disable`, `@ts-ignore` or `as any` to make an error go away. Disable comments need a written reason (`// eslint-disable-next-line rule -- why`), and reviewers will ask about every one.
- `eslint-suppressions.json` lists problems that were already in the code when these rules were turned on. Do not add to it. If you fix one of those problems, run `pnpm exec eslint --prune-suppressions` and commit the smaller file.

### Server and client code

Files with `"use client"` run in the visitor's browser. Anything under `lib/server/`, `lib/db/` or `models/` is marked `server-only`, and the build fails if browser code imports it, because that would ship database code and secrets to every visitor. Fetch data in a server component or an API route and pass it down as props. Importing only types (`import type { ... }`) is fine.

A file starting with `"use server"` turns every exported function into a public endpoint anyone can call. Only use it for real Server Actions, and check the session inside each one.

## Commits

### Sign off your commits

Every commit needs a `Signed-off-by:` line, which certifies you wrote the code and may contribute it under the project's license (the [Developer Certificate of Origin](https://developercertificate.org/)). Add it with `-s`:

```bash
git commit -s -m "fix(members): show the year tabs on small screens"
```

Forgot? Sign off every commit in your branch and update the PR:

```bash
git rebase --signoff origin/staging
git push --force-with-lease
```

### Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): what changed`, in lower case, with no full stop. Say what the change does, not what you did ("fix(events): hide registration for past events", not "fixed bug").

## Pull requests

### Pull request titles

PRs are squash-merged, so the PR title becomes the commit on `staging`. It must follow the same format as commit messages. Allowed types: `feat`, `fix`, `perf`, `refactor`, `style`, `test`, `docs`, `build`, `ci`, `chore`, `revert`.

### Keep PRs small

A PR may change at most 500 lines, not counting the lockfile. Small PRs get reviewed faster and more carefully. If yours is bigger, it almost always contains more than one change; split it. If it really cannot be split (a generated file, a rename), ask a maintainer for the `allow-large` label.

### Delete code, do not comment it out

Git keeps every old version. Commented-out code goes stale, confuses readers and still has to be maintained. If a feature is turned off temporarily, put it behind a flag in `lib/constants` instead.

### Dependencies

Ask in the issue before adding a package. Every dependency is code we have to trust, update and ship. Check whether the platform or an existing package already does the job. New dependencies are scanned for known vulnerabilities.

### Using AI tools

AI tools are welcome, and you are responsible for every line you submit. Before opening a PR, read the whole diff and make sure you can explain each change if a reviewer asks. Delete anything you cannot explain. Say in the PR which tools you used.

## Review

A maintainer reviews every PR. Reply to each comment, either with a fix or a reason. Push fixes as new commits while the review is open; they are squashed on merge.
