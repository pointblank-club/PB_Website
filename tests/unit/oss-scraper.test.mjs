import assert from "node:assert/strict";
import { describe, it, before, afterEach } from "node:test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const jiti = createJiti(import.meta.url, { alias: { "@": repoRoot } });

let mongoose, OrgList, OrgV2, ContributionV2, orgsData, github, cv2;
let origOrgUpdate, origContribBulk;
const origSetTimeout = globalThis.setTimeout;

before(async () => {
  mongoose = (await jiti.import("mongoose")).default;
  globalThis.mongooseCache = { conn: null, promise: Promise.resolve(mongoose) };
  OrgList = (await jiti.import("@/lib/db/models/orgList")).default;
  OrgV2 = (await jiti.import("@/lib/db/models/orgsV2")).default;
  ContributionV2 = (await jiti.import("@/lib/db/models/contributionsV2")).default;
  orgsData = await jiti.import("@/lib/data/orgs");
  github = await jiti.import("@/lib/server/scrapers/github");
  cv2 = await jiti.import("@/lib/server/contributionsV2");
  mongoose.connection.readyState = 1;
  globalThis.mongooseCache.conn = mongoose;
  origOrgUpdate = OrgV2.findOneAndUpdate;
  origContribBulk = ContributionV2.bulkWrite;
  OrgList.find = () => ({ lean: async () => [{ login: "kubernetes", programs: ["gsoc"] }] });
  await orgsData.refreshOrgTagCache();
});

afterEach(() => {
  globalThis.setTimeout = origSetTimeout;
  OrgV2.findOneAndUpdate = origOrgUpdate;
  ContributionV2.bulkWrite = origContribBulk;
  github.clearGitHubCaches();
});

describe("OSS scraper", () => {
  it("1. reuses one shared Octokit client until cleared", () => {
    const first = github.getSharedOctokit();
    assert.equal(github.getSharedOctokit(), first);
    github.clearGitHubCaches();
    assert.notEqual(github.getSharedOctokit(), first);
  });

  it("2. caps secondary rate-limit retries at <3 and <=300s through createOctokit()", async () => {
    globalThis.setTimeout = (fn, ms, ...args) => origSetTimeout(fn, ms >= 1000 ? 0 : ms, ...args);
    const client = github.createOctokit();
    const hitLimit = (retryAfter) => {
      let calls = 0;
      const req = client.request("GET /orgs/{org}", {
        org: "kubernetes",
        request: {
          fetch: async () => {
            calls++;
            return new Response(JSON.stringify({ message: "You have exceeded a secondary rate limit." }), {
              status: 403,
              headers: { "content-type": "application/json", "retry-after": String(retryAfter) },
            });
          },
        },
      });
      return assert.rejects(() => req, { status: 403 }).then(() => calls);
    };

    assert.equal(await hitLimit(1), 4);
    assert.equal(await hitLimit(301), 1);
  });

  it("3. splits ranges >1000 contiguously and reuses Path A org cache", async () => {
    const client = github.getSharedOctokit();
    let orgCalls = 0;
    const queries = [];
    client.rest.orgs.get = async () => {
      orgCalls++;
      return { data: { login: "Kubernetes", public_repos: 10, followers: 50, avatar_url: "https://a.test/1.png", html_url: "https://github.com/kubernetes" } };
    };
    client.paginate.iterator = async function* (_fn, params) {
      queries.push(params.q);
      if (params.q.includes("org:kubernetes")) {
        const [, f, t] = params.q.match(/merged:(\d{4}-\d{2}-\d{2})\.\.(\d{4}-\d{2}-\d{2})/);
        const days = Math.round((Date.parse(`${t}T00:00:00Z`) - Date.parse(`${f}T00:00:00Z`)) / 86_400_000) + 1;
        yield { data: days >= 2 ? Object.assign([], { total_count: 1001 }) : [{ html_url: `https://github.com/kubernetes/k8s/pull/${f}`, title: "PR", repository_url: "https://api.github.com/repos/kubernetes/k8s", pull_request: { merged_at: `${f}T12:00:00Z` } }] };
      }
    };

    const today = new Date().toISOString().split("T")[0];
    const since = new Date(Date.parse(`${today}T00:00:00Z`) - 3 * 86_400_000);
    const prs1 = await github.fetchGitHubMergedPRs({ username: "alice", memberName: "Alice", customOrgLinks: ["https://github.com/Kubernetes"], since });
    const prs2 = await github.fetchGitHubMergedPRs({ username: "bob", memberName: "Bob", customOrgLinks: ["https://github.com/kubernetes"], since });

    assert.equal(orgCalls, 1);
    assert.equal(prs1.length, 4);
    assert.equal(prs1[0].orgAvatarUrl, "https://a.test/1.png");
    assert.equal(prs2[0].orgHtmlUrl, "https://github.com/kubernetes");
    assert.equal(queries.filter((q) => !q.includes("org:") && q.includes("author:alice")).length, 1);
  });

  it("4. saveContributions uses bulkWrite for contributions and surfaces errors", async () => {
    const contribCalls = [];
    OrgV2.findOneAndUpdate = async () => {};
    ContributionV2.bulkWrite = async (ops, opts) => contribCalls.push({ ops, opts });

    await cv2.saveContributions([{
      memberName: "Alice", username: "alice", platform: "github", repoFullName: "Kubernetes/k8s", orgLogin: "Kubernetes",
      orgAvatarUrl: "", orgHtmlUrl: "https://github.com/kubernetes", title: "PR", url: "https://github.com/kubernetes/k8s/pull/1", mergedAt: new Date("2025-06-01T00:00:00Z"),
    }]);
    assert.deepEqual(contribCalls[0].opts, { ordered: false, throwOnValidationError: true });
    assert.equal(contribCalls[0].ops[0].updateOne.update.$set.tag, "gsoc");

    ContributionV2.bulkWrite = async () => { throw new Error("write failed"); };
    await assert.rejects(() => cv2.saveContributions([{ memberName: "Alice", username: "alice", platform: "github", repoFullName: "a/b", orgLogin: "a", orgAvatarUrl: "", orgHtmlUrl: "https://github.com/a", title: "PR", url: "https://github.com/a/b/pull/1", mergedAt: new Date() }]), /write failed/);
  });
});
