/* eslint-disable @typescript-eslint/no-explicit-any */
import { Octokit } from "@octokit/rest";
import { throttling } from "@octokit/plugin-throttling";
import { retry } from "@octokit/plugin-retry";
import { getOrgTagSync } from "@/lib/data/orgs";
import type { RawContribution, RepoDetails, OrgDetails } from "./types";

const OctokitWithPlugins = Octokit.plugin(throttling, retry);

export function createOctokit(): InstanceType<typeof OctokitWithPlugins> {
  return new OctokitWithPlugins({
    auth: process.env.TOKEN_GITHUB,
    throttle: {
      onRateLimit: (retryAfter: number, _options: any, _octokit: any, retryCount: number) => {
        console.warn(`[GitHub] Rate limit — retrying after ${retryAfter}s (attempt ${retryCount + 1}/3)`);
        return retryCount < 3;
      },
      onSecondaryRateLimit: (retryAfter: number, options: any, _octokit: any, retryCount: number) => {
        const retry = retryCount < 3 && retryAfter <= 300;
        console.warn(`[GitHub] Secondary rate limit on ${options.url} (${retryAfter}s, retry=${retryCount})`);
        return retry;
      },
    },
  });
}

//Caches

const repoCache     = new Map<string, RepoDetails | null>();
const upstreamCache = new Map<string, RepoDetails | null>();
const orgCache      = new Map<string, OrgDetails | null>();
let sharedOctokit: InstanceType<typeof OctokitWithPlugins> | null = null;

export function getSharedOctokit(): InstanceType<typeof OctokitWithPlugins> {
  if (!sharedOctokit) sharedOctokit = createOctokit();
  return sharedOctokit;
}

export function clearGitHubCaches(): void {
  repoCache.clear();
  upstreamCache.clear();
  orgCache.clear();
  sharedOctokit = null;
}

//Helpers

export function extractOrgLogin(link: string): string | null {
  try {
    const url = new URL(link.startsWith("http") ? link : `https://${link}`);
    if (!url.hostname.includes("github.com")) return null;
    // pathname: "/org" or "/org/repo" — we want only the first segment
    const login = url.pathname.replace(/^\//, "").split("/")[0];
    return login || null;
  } catch {
    return null;
  }
}

async function getRepoDetails(
  octokit: InstanceType<typeof OctokitWithPlugins>,
  repoFullName: string
): Promise<RepoDetails | null> {
  if (repoCache.has(repoFullName)) return repoCache.get(repoFullName)!;
  try {
    const [owner, repo] = repoFullName.split("/");
    const { data } = await octokit.rest.repos.get({ owner, repo });
    const details: RepoDetails = {
      full_name:        data.full_name,
      stargazers_count: data.stargazers_count,
      private:          data.private,
      fork:             data.fork,
      size:             data.size,
      owner: {
        login:      data.owner.login,
        type:       data.owner.type,
        avatar_url: data.owner.avatar_url,
      },
      parent_full_name: data.fork && data.parent ? data.parent.full_name : undefined,
    };
    repoCache.set(repoFullName, details);
    return details;
  } catch (err: any) {
    if (err.status === 404) { repoCache.set(repoFullName, null); return null; }
    throw err;
  }
}

async function resolveUpstream(
  octokit: InstanceType<typeof OctokitWithPlugins>,
  fork: RepoDetails
): Promise<RepoDetails | null> {
  if (!fork.fork) return fork;
  if (upstreamCache.has(fork.full_name)) return upstreamCache.get(fork.full_name)!;
  const upstreamName = fork.parent_full_name;
  if (!upstreamName) { upstreamCache.set(fork.full_name, null); return null; }
  const upstream = await getRepoDetails(octokit, upstreamName);
  upstreamCache.set(fork.full_name, upstream);
  return upstream;
}

export async function getOrgDetails(
  octokit: InstanceType<typeof OctokitWithPlugins>,
  orgLogin: string
): Promise<OrgDetails | null> {
  const key = orgLogin.toLowerCase();
  if (orgCache.has(key)) return orgCache.get(key)!;
  try {
    const { data } = await octokit.rest.orgs.get({ org: orgLogin });
    const details: OrgDetails = {
      login: data.login,
      public_repos: data.public_repos,
      followers: data.followers,
      avatar_url: data.avatar_url || "",
      html_url: data.html_url || `https://github.com/${key}`,
    };
    orgCache.set(key, details);
    return details;
  } catch (err: any) {
    if (err.status === 404) { orgCache.set(key, null); return null; }
    throw err;
  }
}

//OSS validation

type RejectionReason = "private" | "own-repo" | "user-owned-low-stars" | "low-signal";

interface OSSCheckResult {
  valid:         boolean;
  reason?:       RejectionReason;
  effectiveRepo: RepoDetails;
}

async function isValidOSS(
  octokit: InstanceType<typeof OctokitWithPlugins>,
  repo: RepoDetails,
  username: string,
  customOrgLogins: Set<string>,
): Promise<OSSCheckResult> {

  if (repo.owner.login.toLowerCase() === username.toLowerCase()) {
    return {
      valid: false,
      reason: "own-repo",
      effectiveRepo: repo,
    };
  }

  let effective = repo;

  if (repo.fork) {
    const upstream = await resolveUpstream(octokit, repo);
    if (upstream) effective = upstream;
  }

  const orgLogin = effective.owner.login;

  if (effective.private) {
    return {
      valid: false,
      reason: "private",
      effectiveRepo: effective,
    };
  }

  if (orgLogin.toLowerCase() === username.toLowerCase()) {
    return {
      valid: false,
      reason: "own-repo",
      effectiveRepo: effective,
    };
  }

  if (customOrgLogins.has(orgLogin.toLowerCase())) {
    return {
      valid: true,
      effectiveRepo: effective,
    };
  }

  if (getOrgTagSync(orgLogin) !== "none") {
    return {
      valid: true,
      effectiveRepo: effective,
    };
  }

  if (effective.owner.type === "Organization") {
    const orgDetails = await getOrgDetails(octokit, orgLogin);

    if (orgDetails && orgDetails.public_repos >= 5 && orgDetails.followers >= 20) {
      return {
        valid: true,
        effectiveRepo: effective,
      };
    }

    if (effective.stargazers_count >= 50) {
      return {
        valid: true,
        effectiveRepo: effective,
      };
    }
  }

  return {
    valid: false,
    reason: "low-signal",
    effectiveRepo: effective,
  };
}
//Date helpers

function buildDateRanges(since: Date | undefined): Array<{ from: string; to: string }> {
  const from = since ? since.toISOString().split("T")[0] : "2019-01-01";
  const to   = new Date().toISOString().split("T")[0];
  return from > to ? [] : [{ from, to }];
}

async function* searchMergedPRs(
  octokit: InstanceType<typeof OctokitWithPlugins>,
  baseQuery: string,
  from: string,
  to: string,
): AsyncIterable<{ data: any[] }> {
  const fromMs = Date.parse(`${from}T00:00:00Z`);
  const toMs = Date.parse(`${to}T00:00:00Z`);
  if (fromMs > toMs) return;

  const iterator = octokit.paginate.iterator(octokit.rest.search.issuesAndPullRequests, {
    q:        `${baseQuery} merged:${from}..${to}`,
    sort:     "updated",
    order:    "desc",
    per_page: 100,
  });

  let warned = false;
  for await (const page of iterator) {
    const data = page.data as any[] & { total_count?: number; incomplete_results?: boolean };
    if ((data.total_count ?? 0) > 1000 && from !== to) {
      const totalDays = Math.round((toMs - fromMs) / 86_400_000);
      const midMs = fromMs + Math.floor(totalDays / 2) * 86_400_000;
      const leftTo = new Date(midMs).toISOString().split("T")[0];
      const rightFrom = new Date(midMs + 86_400_000).toISOString().split("T")[0];
      yield* searchMergedPRs(octokit, baseQuery, from, leftTo);
      yield* searchMergedPRs(octokit, baseQuery, rightFrom, to);
      return;
    }
    if (((data.total_count ?? 0) > 1000 || data.incomplete_results) && !warned) {
      warned = true;
      console.warn(`[GitHub] Search limit/incomplete on ${from}..${to} for "${baseQuery}" (total_count=${data.total_count ?? 0}, incomplete=${Boolean(data.incomplete_results)})`);
    }
    yield page;
  }
}

//Targeted org fetch (Path A)

async function fetchPRsForOrg(
  octokit: InstanceType<typeof OctokitWithPlugins>,
  username: string,
  memberName: string,
  orgLogin: string,
  seenUrls: Set<string>,
  since: Date | undefined,
): Promise<RawContribution[]> {
  const results: RawContribution[] = [];

  // Fetch org metadata for avatar / html_url display fields
  let orgAvatarUrl = "";
let orgHtmlUrl   = `https://github.com/${orgLogin}`;

try {
  const details = await getOrgDetails(octokit, orgLogin);
  if (details) {
    orgAvatarUrl = details.avatar_url || "";
    orgHtmlUrl = details.html_url || `https://github.com/${orgLogin}`;
  }

} catch(err: any) {
  //Eat 5 star do nothing!
  console.warn(`[GitHub/org] Failed to fetch org ${orgLogin}: ${err?.message}`);
}

  const [range] = buildDateRanges(since);
  if (!range) return results;

  try {
    const iterator = searchMergedPRs(
      octokit,
      `author:${username} type:pr is:merged is:public org:${orgLogin}`,
      range.from,
      range.to,
    );

    orgHtmlUrl = orgHtmlUrl || `https://github.com/${orgLogin}`;
    for await (const page of iterator) {
      for (const pr of page.data) {
        if (seenUrls.has(pr.html_url)) continue;
        seenUrls.add(pr.html_url);

        const mergedAt = pr.pull_request?.merged_at;
        if (!mergedAt) continue;

        const repoFullName = pr.repository_url.replace("https://api.github.com/repos/", "");
        results.push({
          memberName,
          username,
          platform:     "github",
          repoFullName,
          orgLogin:     orgLogin.toLowerCase(),
          orgAvatarUrl,
          orgHtmlUrl,
          title:    pr.title,
          url:      pr.html_url,
          mergedAt: new Date(mergedAt),
        });
      }
    }
  } catch (err: any) {
    if (err.status === 422 || err.status === 404) {
      console.warn(`[GitHub/org] Skipping org=${orgLogin} for ${username}: HTTP ${err.status}`);
    } else {
      throw err;
    }
  }

  console.log(`[GitHub/org] ${username} @ ${orgLogin} → ${results.length} PRs`);
  return results;
}

//Main export

export interface GitHubFetchOptions {
  username:       string;
  memberName:     string;
  customOrgLinks: string[];  
  since?:         Date;
}

export async function fetchGitHubMergedPRs(options: GitHubFetchOptions): Promise<RawContribution[]> {
  const { username, memberName, customOrgLinks, since } = options;
  const octokit = getSharedOctokit();

  const customOrgLogins = new Set<string>(
    customOrgLinks
      .map(extractOrgLogin)
      .filter((l): l is string => l !== null)
      .map((l) => l.toLowerCase())
  );

  let searchFetched = 0, searchAccepted = 0, skippedSeen = 0;
  const rejectionCounts: Record<string, number> = {};
  const logRejection = (reason: string) => {
    rejectionCounts[reason] = (rejectionCounts[reason] ?? 0) + 1;
  };

  console.log(
    `[GitHub] Fetching PRs for ${username}` +
    (customOrgLogins.size ? ` | explicit orgs: ${[...customOrgLogins].join(", ")}` : "")
  );

  const results: RawContribution[] = [];
  const seenUrls = new Set<string>();

  for (const orgLogin of customOrgLogins) {
    try {
      const orgPRs = await fetchPRsForOrg(
        octokit, username, memberName, orgLogin, seenUrls, since
      );
      results.push(...orgPRs);
    } catch (err: any) {
      console.error(`[GitHub/org] Failed for ${username} @ ${orgLogin}: ${err.message}`);
    }
  }

  //Path B broad Search sweep for everything 
  for (const { from, to } of buildDateRanges(since)) {
    try {
      const iterator = searchMergedPRs(
        octokit,
        `author:${username} type:pr is:pr is:merged is:public`,
        from,
        to,
      );

      let pages = 0;
      for await (const page of iterator) {
        pages++;
        searchFetched += page.data.length;

        for (const pr of page.data) {
          if (seenUrls.has(pr.html_url)) { skippedSeen++; continue; }
          seenUrls.add(pr.html_url);

          const mergedAt = pr.pull_request?.merged_at;
          if (!mergedAt) { logRejection("no-merged-at"); continue;}
          if (!pr.pull_request) continue; 
          if (!pr.pull_request.merged_at) continue;
          

          const repoFullName = pr.repository_url.replace("https://api.github.com/repos/", "");

          let repo: RepoDetails | null = null;
          try {
            repo = await getRepoDetails(octokit, repoFullName);
          } catch (err: any) {
            console.warn(`[GitHub] Could not fetch repo ${repoFullName}: ${err.message}`);
          }

          if (!repo) { logRejection("repo-fetch-failed"); continue; }

          const check = await isValidOSS(octokit, repo, username, customOrgLogins);
          if (!check.valid) { logRejection(check.reason ?? "unknown"); continue; }

          const eff = check.effectiveRepo;
          results.push({
            memberName, username, platform: "github",
            repoFullName,
            orgLogin:     eff.owner.login.toLowerCase(),
            orgAvatarUrl: eff.owner.avatar_url,
            orgHtmlUrl:   `https://github.com/${eff.owner.login}`,
            title:        pr.title,
            url:          pr.html_url,
            mergedAt:     new Date(mergedAt),
          });
          searchAccepted++;
        }
      }

      if (pages > 0) console.log(`[GitHub] ${username} range=${from}..${to} → ${pages} pages`);
    } catch (err: any) {
      if (err.status === 422) {
        console.warn(`[GitHub] 422 for ${username} range=${from}..${to}`);
        continue;
      }
      throw err;
    }
  }

  console.log(
    `[GitHub] ${username} done — total=${results.length} ` +
    `(orgFetch=${results.length - searchAccepted}, searchAccepted=${searchAccepted}) ` +
    `searchFetched=${searchFetched} seenDups=${skippedSeen} ` +
    `rejections=${JSON.stringify(rejectionCounts)}`
  );

  return results;
}