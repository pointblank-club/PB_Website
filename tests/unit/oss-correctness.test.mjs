import assert from "node:assert/strict";
import { describe, it, before, afterEach } from "node:test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const jiti = createJiti(import.meta.url, { alias: { "@": repoRoot } });

let mongoose, ContributionV2, OrgV2, OrgList, orgsData, github, gitlab, cv2;
const originalFetch = globalThis.fetch;

before(async () => {
  mongoose = (await jiti.import("mongoose")).default;
  globalThis.mongooseCache = { conn: null, promise: Promise.resolve(mongoose) };

  ContributionV2 = (await jiti.import("@/lib/db/models/contributionsV2")).default;
  OrgV2 = (await jiti.import("@/lib/db/models/orgsV2")).default;
  OrgList = (await jiti.import("@/lib/db/models/orgList")).default;
  orgsData = await jiti.import("@/lib/data/orgs");
  github = await jiti.import("@/lib/server/scrapers/github");
  gitlab = await jiti.import("@/lib/server/scrapers/gitlab");
  cv2 = await jiti.import("@/lib/server/contributionsV2");

  mongoose.connection.readyState = 1;
  globalThis.mongooseCache.conn = mongoose;

  OrgList.find = () => ({ lean: async () => [] });
  await orgsData.refreshOrgTagCache();
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("PR 1 fixes", () => {
  it("1 & 2. lowercases orgLogin and pairs username with GitHub-first platform in aggregations", async () => {
    const pipelines = [];
    ContributionV2.aggregate = async (p) => { pipelines.push(p); return []; };

    await cv2.getOrgBreakdown();
    await cv2.getContributorStats();
    await cv2.getGlobalStats();

    assert.deepEqual(pipelines[0][0].$group._id, { $toLower: "$orgLogin" });
    assert.deepEqual(pipelines[1][1].$group.githubUsernames, {
      $addToSet: { $cond: [{ $eq: ["$platform", "github"] }, "$username", "$$REMOVE"] },
    });
    assert.deepEqual(pipelines[1][1].$group.gitlabUsernames, {
      $addToSet: { $cond: [{ $eq: ["$platform", "gitlab"] }, "$username", "$$REMOVE"] },
    });
    assert.deepEqual(pipelines[1][2].$project.username, {
      $ifNull: [
        { $arrayElemAt: ["$githubUsernames", 0] },
        { $arrayElemAt: ["$gitlabUsernames", 0] },
      ],
    });
    assert.deepEqual(pipelines[1][1].$group.orgs, { $addToSet: { $toLower: "$orgLogin" } });
    assert.deepEqual(pipelines[2][0].$group.orgs, { $addToSet: { $toLower: "$orgLogin" } });
  });

  it("3. throws HTTP status on !res.ok, skips 403 per project, and lowercases GitLab orgLogin", async () => {
    globalThis.fetch = async () => new Response("rate limited", { status: 429 });
    await assert.rejects(() => gitlab.gitlabPaginate("/projects/1/merge_requests"), { status: 429 });

    globalThis.fetch = async (url) => {
      const u = String(url);
      if (u.includes("contributed_projects")) {
        return new Response(JSON.stringify([
          { id: 1, path_with_namespace: "Secret/repo", namespace: { kind: "group", path: "Secret", avatar_url: null, web_url: "" }, star_count: 100, visibility: "public" },
          { id: 2, path_with_namespace: "GNOME/Initiatives/gtk", namespace: { kind: "group", path: "Initiatives", avatar_url: "/sub.png", web_url: "https://gitlab.com/groups/GNOME/Initiatives" }, star_count: 100, visibility: "public" },
        ]), { status: 200 });
      }
      if (u.includes("/projects/1/")) return new Response("forbidden", { status: 403 });
      return new Response(JSON.stringify([
        { title: "Fix", web_url: "https://gitlab.com/GNOME/Initiatives/gtk/-/merge_requests/1", merged_at: "2026-01-01T00:00:00Z", author: { id: 9, username: "gl" } },
      ]), { status: 200 });
    };

    const mrs = await gitlab.fetchGitLabMergedMRs({ username: "gl", memberName: "Alice", gitlabUserId: 9, customOrgLinks: [] });
    assert.equal(mrs.length, 1);
    assert.equal(mrs[0].orgLogin, "gnome");
    assert.equal(mrs[0].orgHtmlUrl, "https://gitlab.com/gnome");
    assert.equal(mrs[0].orgAvatarUrl, "");
  });

  it("4. matches GitLab custom org URLs by exact group segment instead of substring", async () => {
    const project = (pathWithNs, group, stars = 10) => ({
      id: 1, path_with_namespace: pathWithNs, star_count: stars, visibility: "public",
      namespace: { kind: "group", path: group, avatar_url: null, web_url: `https://gitlab.com/${group}` },
    });

    assert.equal(gitlab.isValidGitLabRepo(project("a/tool", "a"), "dev", ["https://gitlab.com/apache"]), false);
    assert.equal(gitlab.isValidGitLabRepo(project("org/tool", "org"), "dev", ["https://gitlab.com/my-org"]), false);
    assert.equal(gitlab.isValidGitLabRepo(project("apache/airflow", "apache"), "dev", ["https://evilgitlab.com/apache"]), false);
    assert.equal(gitlab.isValidGitLabRepo(project("gitlab-org/frontend/eslint", "frontend"), "dev", ["https://gitlab.com/GitLab-Org"]), true);
    assert.equal(gitlab.isValidGitLabRepo(project("gitlab-org/frontend/eslint", "frontend"), "dev", ["https://gitlab.com/groups/GitLab-Org"]), true);
    assert.equal(gitlab.isValidGitLabRepo(project("dev/sub/tool", "sub"), "dev", ["https://gitlab.com/dev"]), false);
    assert.equal(gitlab.isValidGitLabRepo(project("apache/airflow", "apache"), "dev", ["  https://gitlab.com/apache  "]), true);
    assert.equal(gitlab.isValidGitLabRepo(project("apache/airflow", "apache", 49), "dev", []), false);
    assert.equal(gitlab.isValidGitLabRepo(project("apache/airflow", "apache", 50), "dev", []), true);
    assert.equal(gitlab.isValidGitLabRepo(project("someone/apache/tool", "apache"), "dev", ["https://gitlab.com/apache"]), false);

    OrgList.find = () => ({ lean: async () => [{ login: "gnome", programs: ["gsoc"] }] });
    await orgsData.refreshOrgTagCache();
    assert.equal(gitlab.isValidGitLabRepo(project("gnome/Initiatives/app", "Initiatives", 5), "dev", []), true);
    OrgList.find = () => ({ lean: async () => [] });
    await orgsData.refreshOrgTagCache();
  });

  it("5. saveContributions stores lowercased orgLogin in orgs_v2 and contributions_v2", async () => {
    const orgCalls = [];
    const contribCalls = [];
    OrgV2.findOneAndUpdate = async (filter, update) => { orgCalls.push({ filter, update }); };
    ContributionV2.findOneAndUpdate = async (filter, update) => { contribCalls.push({ filter, update }); };

    await cv2.saveContributions([{
      memberName: "Alice", username: "AliceGH", platform: "github",
      repoFullName: "Kubernetes/kubernetes", orgLogin: "Kubernetes",
      orgAvatarUrl: "", orgHtmlUrl: "https://github.com/Kubernetes",
      title: "Fix", url: "https://github.com/Kubernetes/kubernetes/pull/1",
      mergedAt: new Date("2026-01-01T00:00:00Z"),
    }]);

    assert.equal(orgCalls[0].filter.login, "kubernetes");
    assert.equal(contribCalls[0].update.$set.orgLogin, "kubernetes");
  });

  it("6. GitHub getOrgDetails reuses orgCache across mixed-case keys", async () => {
    github.clearGitHubCaches();
    let calls = 0;
    const fakeOctokit = {
      rest: {
        orgs: {
          get: async () => {
            calls++;
            return { data: { login: "Kubernetes", public_repos: 10, followers: 50 } };
          },
        },
      },
    };

    const first = await github.getOrgDetails(fakeOctokit, "Kubernetes");
    const second = await github.getOrgDetails(fakeOctokit, "kubernetes");
    assert.equal(calls, 1);
    assert.deepEqual(second, first);
  });

  it("7. getMemberPRs matches orgLogin case-insensitively", async () => {
    let capturedMatch = null;
    ContributionV2.find = (match) => {
      capturedMatch = match;
      return {
        sort() { return this; },
        skip() { return this; },
        limit() { return this; },
        lean: async () => [],
      };
    };
    ContributionV2.countDocuments = async () => 0;

    await cv2.getMemberPRs({ orgLogin: "Kubernetes" });
    assert.deepEqual(capturedMatch.$expr, {
      $eq: [{ $toLower: "$orgLogin" }, "kubernetes"],
    });
  });
});
