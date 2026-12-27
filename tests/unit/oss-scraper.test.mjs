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
const origFetch = globalThis.fetch;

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
  globalThis.fetch = origFetch;
  OrgV2.findOneAndUpdate = origOrgUpdate;
  ContributionV2.bulkWrite = origContribBulk;
  github.clearGitHubCaches();
});

describe("OSS scraper", () => {
  it("1. caps secondary rate-limit retries at <3 and <=300s through createOctokit()", async () => {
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

  it("2. searches one range per year and reuses cached org details", async () => {
    let orgCalls = 0;
    const queries = [];
    globalThis.fetch = async (url) => {
      const u = String(url);
      const json = (body) => Object.defineProperty(new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } }), "url", { value: u });
      if (u.includes("/search/")) {
        queries.push(new URL(u).searchParams.get("q"));
        return json({ total_count: 0, items: [] });
      }
      orgCalls++;
      return json({ login: "Kubernetes", public_repos: 10, followers: 50, avatar_url: "https://a.test/1.png", html_url: "https://github.com/kubernetes" });
    };
    globalThis.setTimeout = (fn, ms, ...args) => origSetTimeout(fn, 0, ...args);

    const since = new Date();
    for (const username of ["alice", "bob"]) {
      await github.fetchGitHubMergedPRs({ username, memberName: username, customOrgLinks: ["https://github.com/Kubernetes"], since });
    }

    assert.equal(orgCalls, 1);
    assert.equal(queries.length, 4);
  });

  it("3. saveContributions uses bulkWrite for contributions and surfaces errors", async () => {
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
