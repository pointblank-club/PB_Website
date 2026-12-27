import { setTimeout as delay } from "node:timers/promises";
import type { RawContribution } from "./types";

const LINUX_LOG_BASE =
  "https://git.kernel.org/pub/scm/linux/kernel/git/torvalds/linux.git/log/";

const KERNEL_REPO = "torvalds/linux";
const KERNEL_ORG = "linux-kernel";

const KERNEL_AVATAR =
  "https://www.kernel.org/theme/images/logos/favicon.png";

const MAX_PAGES = 200;
const SEARCH_TIMEOUT_MS = 15_000;
const KERNEL_LOG_TIMEOUT_MS = 45_000;
const INCREMENTAL_BUDGET_MS = 35_000;
const MAX_CONCURRENT_LOOKUPS = 3;

export interface LinuxFetchOptions {
  kernelName?: string | null;
  kernelEmail?: string | null;
  memberName: string;
  since?: Date;
}

interface ParsedCommit {
  hash: string;
  authorName?: string;
  title: string;
  url: string;
  date: Date;
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_, dec) =>
      String.fromCodePoint(parseInt(dec, 10))
    )
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    // cspell:disable-next-line
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();
}

interface CommitPage {
  commits: ParsedCommit[];
  next?: number;
}

class HttpError extends Error {
  constructor(status: number, retryable: boolean) {
    super(`HTTP ${status}`);
    this.retryable = retryable;
  }
  readonly retryable: boolean;
}

// Only send the GitHub token to the fixed GitHub API endpoint.
async function fetchPage(
  query: string,
  byEmail: boolean,
  useSearch: boolean,
  cursor: number,
  since: Date | undefined,
  signal: AbortSignal,
): Promise<CommitPage> {
  const headers: Record<string, string> = {
    "User-Agent": "PointBlank-ContributionTracker/1.0",
  };
  let url: URL;
  if (useSearch) {
    url = new URL("https://api.github.com/search/commits");
    const field = byEmail ? "author-email" : "author-name";
    const author = query.replace(/["\\]/g, " ");
    const after = since ? ` committer-date:>=${since.toISOString().slice(0, 10)}` : "";
    url.searchParams.set("q", `repo:${KERNEL_REPO} ${field}:"${author}"${after}`);
    url.searchParams.set("per_page", "100");
    url.searchParams.set("page", String(cursor));
    headers.Accept = "application/vnd.github+json";
    if (process.env.TOKEN_GITHUB) {
      headers.Authorization = `Bearer ${process.env.TOKEN_GITHUB}`;
    }
  } else {
    url = new URL(LINUX_LOG_BASE);
    url.search = new URLSearchParams({
      qt: "author", q: query, ofs: String(cursor),
    }).toString();
  }

  const response = await fetch(url, { headers, signal, cache: "no-store" });
  if (!response.ok) {
    const { status } = response;
    const retryable = (status === 408 || status >= 500) &&
      !response.headers.has("retry-after");
    await response.body?.cancel();
    throw new HttpError(status, retryable);
  }

  if (useSearch) {
    const data: { items: GitHubCommit[]; total_count: number; incomplete_results: boolean } =
      await response.json();
    // GitHub search only exposes the first 1,000 hits. Never report a truncated history as complete.
    if (!Array.isArray(data.items) || data.incomplete_results || data.total_count > 1000) {
      throw new Error("Incomplete GitHub commit search");
    }
    const commits = data.items.flatMap(({ sha, commit }) => {
      const author = byEmail ? commit.author?.email : commit.author?.name;
      if (author?.trim().toLowerCase() !== query.toLowerCase()) return [];
      const title = commit.message.split("\n", 1)[0].trim();
      const date = new Date(commit.committer?.date ?? "");
      if (!title || !/^[0-9a-f]{40}$/i.test(sha) || !Number.isFinite(+date)) return [];
      return [{
        hash: sha, title, date, authorName: commit.author?.name,
        url: new URL(`../commit/?id=${sha}`, LINUX_LOG_BASE).toString(),
      }];
    });
    const more = response.headers.get("link")?.includes('rel="next"');
    return { commits, next: more ? cursor + 1 : undefined };
  }

  const html = await response.text();
  if (!/<table[^>]*class=['"]list\b/i.test(html)) {
    throw new Error("Unexpected kernel.org log page");
  }
  const commits = parseLinuxCommits(html);
  const next = html.match(/href=['"][^'"]*?[?&](?:amp;)?ofs=(\d+)['"]>\[next\]/i);
  return { commits, next: next ? Number(next[1]) : undefined };
}

interface GitHubCommit {
  sha: string;
  commit: {
    author: { email: string; name?: string } | null;
    committer: { date: string } | null;
    message: string;
  };
}

function parseLinuxCommits(html: string): ParsedCommit[] {
  const out: ParsedCommit[] = [];
  const seen = new Set<string>();

  for (const row of html.split(/<tr[\s>]/i).slice(1)) {
    const link = row.match(
      /<a[^>]*href=['"]([^'"]*\/commit\/\?id=([0-9a-f]{40}))[^'"]*['"][^>]*>([\s\S]*?)<\/a>/i
    );

    if (!link) continue;

    const hash = link[2];
    if (seen.has(hash)) continue;

    const title = stripHtml(link[3]);
    if (!title) continue;

    const ts = row.match(
      /title=['"](\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}) ([+-])(\d{2})(\d{2})['"]/
    );
    const day = row.match(/\b(20\d{2}-\d{2}-\d{2})\b/);

    const date = ts
      ? new Date(`${ts[1]}T${ts[2]}${ts[3]}${ts[4]}:${ts[5]}`)
      : day
        ? new Date(`${day[1]}T00:00:00Z`)
        : null;

    if (!date || Number.isNaN(date.getTime())) {
      console.warn(`[Linux] Skipping row with invalid date: ${hash}`);
      continue;
    }

    seen.add(hash);
    out.push({
      hash,
      title,
      url: new URL(link[1], LINUX_LOG_BASE).toString(),
      date,
    });
  }

  return out;
}

async function withRetry(
  request: (signal: AbortSignal) => Promise<CommitPage>,
  budget?: AbortSignal,
): Promise<CommitPage> {
  const attempt = () => {
    budget?.throwIfAborted();
    const timeout = AbortSignal.timeout(SEARCH_TIMEOUT_MS);
    return request(budget ? AbortSignal.any([budget, timeout]) : timeout);
  };

  try {
    return await attempt();
  } catch (error) {
    const transient = error instanceof HttpError
      ? error.retryable
      : error instanceof TypeError || (error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "AbortError"));
    if (!transient || budget?.aborted) throw error;
    await delay(1000, undefined, { signal: budget });
    return attempt();
  }
}

export async function fetchLinuxKernelPatches(options: LinuxFetchOptions) {
  const email = options.kernelEmail?.trim();
  const name = options.kernelName?.trim();
  const query = email || name;
  const { memberName, since } = options;
  const patches: RawContribution[] = [];
  if (!query) return { patches, complete: true };

  const started = Date.now();
  // Manual backfills can span many more pages than the daily scrape.
  const budget = since ? AbortSignal.timeout(INCREMENTAL_BUDGET_MS) : undefined;
  const seen = new Set<string>();
  let useSearch = true;
  let cursor = 1;
  let complete = false;

  for (let page = 1; page <= MAX_PAGES; page++) {
    let result: CommitPage;
    try {
      if (useSearch) {
        result = await withRetry(
          signal => fetchPage(query, !!email, true, cursor, since, signal),
          budget,
        );
      } else {
        // A single longer request lets a cold kernel.org author search finish.
        const timeout = AbortSignal.timeout(KERNEL_LOG_TIMEOUT_MS);
        const signal = budget ? AbortSignal.any([budget, timeout]) : timeout;
        result = await fetchPage(query, !!email, false, cursor, since, signal);
      }
    } catch (error) {
      const reason = error instanceof Error ? error.message : "request failed";
      if (useSearch && !budget?.aborted) {
        console.warn(`[Linux] ${memberName}: ${reason}. Trying kernel.org`);
        useSearch = false;
        cursor = 0;
        continue;
      }
      console.warn(`[Linux] ${memberName} page ${page}: ${reason}`);
      break;
    }

    for (const commit of result.commits) {
      if (seen.has(commit.hash) || (since && commit.date <= since)) continue;
      seen.add(commit.hash);
      patches.push({
        memberName,
        username: name || commit.authorName?.trim() || memberName,
        platform: "linux",
        repoFullName: KERNEL_REPO,
        orgLogin: KERNEL_ORG,
        orgAvatarUrl: KERNEL_AVATAR,
        orgHtmlUrl: "https://www.kernel.org/",
        title: commit.title,
        url: commit.url,
        mergedAt: commit.date,
      });
    }

    const pastWindow = !useSearch && since && result.commits.length > 0 &&
      result.commits.every(commit => commit.date <= since);
    if (result.next === undefined || pastWindow) {
      complete = true;
      break;
    }
    if (result.next <= cursor) break;
    cursor = result.next;
  }

  console.log(
    `[Linux] ${memberName} (${useSearch ? "GitHub search" : "kernel.org"}): ` +
    `${patches.length} commits in ${Date.now() - started}ms${complete ? "" : " (incomplete)"}`
  );
  return { patches, complete };
}

export async function fetchLinuxContributions(members: LinuxFetchOptions[]) {
  const contributors = members.filter(m => m.kernelEmail?.trim() || m.kernelName?.trim());
  // Each worker takes the next available member as soon as its request finishes.
  // Keep results in member order, even when responses arrive out of order.
  const queue = contributors.entries();
  const results: Awaited<ReturnType<typeof fetchLinuxKernelPatches>>[] = [];
  async function worker() {
    for (const [index, member] of queue) {
      try {
        results[index] = await fetchLinuxKernelPatches(member);
      } catch (error) {
        console.error(`[Linux] Failed to scrape ${member.memberName}`, error);
        results[index] = { patches: [], complete: false };
      }
    }
  }

  const count = Math.min(MAX_CONCURRENT_LOOKUPS, contributors.length);
  await Promise.all(Array.from({ length: count }, worker));
  return {
    patches: results.flatMap(result => result.patches),
    incomplete: contributors.filter((_, i) => !results[i].complete).map(m => m.memberName),
  };
}
