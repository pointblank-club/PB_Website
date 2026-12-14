"use client";

import { useMemo, useState } from "react";
import OssHero from "@/components/oss/modules/OssHero";
import OssLatestMerges from "@/components/oss/modules/OssLatestMerges";
import OssOrganizationsPanel from "@/components/oss/modules/OssOrganizationsPanel";
import OssContributorsPanel from "@/components/oss/modules/OssContributorsPanel";
import TabBar from "@/components/ui/TabBar";
import type {
  ContributorSortOptionId,
  ContributorView,
  DashboardTab,
  OrganizationSortOptionId,
  OrganizationTagFilter,
  OrganizationView,
} from "@/components/oss/types";
import {
  SHOW_ORGANIZATION_TAGS,
  TABS,
  matchSearch,
} from "@/components/oss/utils";

// ─── Data fetching & normalization ────────────────────────────────────────────

function buildUrl(endpoint: string, view: "stats" | "orgs" | "contributors") {
  const sep = endpoint.includes("?") ? "&" : "?";
  return `${endpoint}${sep}view=${view}`;
}

interface DashboardData {
  stats: DashboardStats;
  organizations: OrganizationView[];
  contributors: ContributorView[];
}

function getPreferredPlatform(
  platforms: Array<"github" | "gitlab">,
): "github" | "gitlab" | undefined {
  if (platforms.includes("github")) return "github";
  if (platforms.includes("gitlab")) return "gitlab";
  return undefined;
}

async function fetchDashboardData(endpoint: string): Promise<DashboardData> {
  const [statsRes, orgsRes, contributorsRes] = await Promise.all([
    fetch(buildUrl(endpoint, "stats")),
    fetch(buildUrl(endpoint, "orgs")),
    fetch(buildUrl(endpoint, "contributors")),
  ]);

  if (!statsRes.ok || !orgsRes.ok || !contributorsRes.ok) {
    throw new Error("One or more API requests failed. Please try again.");
  }

  const statsJson: StatsResponse = await statsRes.json();
  const orgsJson: OrgsResponse = await orgsRes.json();
  const contributorsJson: ContributorsResponse = await contributorsRes.json();

  // Build a username → memberName lookup from contributors
  const loginToName = new Map<string, string>(
    contributorsJson.data.map((c) => [c.username, c.memberName]),
  );

  // Normalize organizations
  const organizations: OrganizationView[] = orgsJson.data.map((org) => ({
    id: org.orgLogin,
    name: org.orgLogin,
    url: org.orgUrl,
    avatarUrl: org.orgAvatar,
    platform: getPreferredPlatform(org.platforms),
    description: undefined,
    tag: org.tag,
    prCount: org.totalMergedPRs,
    // API doesn't expose commits per-org; default to 0
    commitCount: 0,
    totalContributions: org.totalMergedPRs,
    contributors: org.contributors.map((login) => ({
      id: login,
      name: loginToName.get(login) ?? login,
      login,
      url: `https://${getPreferredPlatform(org.platforms) === "gitlab" ? "gitlab.com" : "github.com"}/${login}`,
      platform: getPreferredPlatform(org.platforms),
    })),
  }));

  // Build an orgLogin → OssOrganizationRef lookup
  const orgRefMap = new Map(
    organizations.map((o) => [
      o.id,
      {
        id: o.id,
        name: o.name,
        prCount: o.prCount,
        url: o.url,
        platform: o.platform,
      },
    ]),
  );

  // Normalize contributors
  const contributors: ContributorView[] = contributorsJson.data.map((c) => ({
    id: c.memberName,
    name: c.memberName,
    login: c.username,
    bio: undefined,
    url: c.username
      ? `https://${getPreferredPlatform(c.platforms) === "gitlab" ? "gitlab.com" : "github.com"}/${c.username}`
      : undefined,
    platform: getPreferredPlatform(c.platforms),
    prCount: c.totalMergedPRs,
    totalContributions: c.totalMergedPRs,
    organizations: c.orgs.map((orgLogin) =>
      orgRefMap.get(orgLogin) ?? { id: orgLogin, name: orgLogin },
    ),
  }));

  const stats: DashboardStats = {
    totalMergedPRs: statsJson.totalMergedPRs,
    totalOrganizations: organizations.length,
    totalContributors: contributors.length,
  };

  return { stats, organizations, contributors };
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function OssDashboard({ data }: { data: DashboardData }) {
  const [activeTab, setActiveTab] = useState<DashboardTab>("organizations");
  const [searchQuery, setSearchQuery] = useState("");
  const [organizationTag, setOrganizationTag] =
    useState<OrganizationTagFilter>("all");
  const [orgSort, setOrgSort] =
    useState<OrganizationSortOptionId>("prCount");
  const [contributorSort, setContributorSort] =
    useState<ContributorSortOptionId>("prCount");

  const query = searchQuery.trim().toLowerCase();

  const organizations: OrganizationView[] = data.organizations;
  const contributors: ContributorView[] = data.contributors;

  const filteredAndSortedOrganizations = useMemo(() => {
    const results = organizations.filter((organization) => {
      const matchesTag =
        !SHOW_ORGANIZATION_TAGS
        || organizationTag === "all"
        || organization.tag === organizationTag;
      const matchesQuery = matchSearch(
        [
          organization.name,
          organization.url,
          organization.description,
          ...(SHOW_ORGANIZATION_TAGS ? [organization.tag] : []),
          ...organization.contributors.map((c) => c.name),
          ...organization.contributors.map((c) => c.login),
        ],
        query,
      );
      return matchesTag && matchesQuery;
    });

    results.sort((l, r) => {
      if (orgSort === "totalContributions")
        return r.totalContributions - l.totalContributions;
      if (orgSort === "prCount") return r.prCount - l.prCount;
      if (orgSort === "contributors")
        return r.contributors.length - l.contributors.length;
      return l.name.localeCompare(r.name);
    });

    return results;
  }, [organizations, orgSort, organizationTag, query]);

  const filteredAndSortedContributors = useMemo(() => {
    const results = contributors.filter((contributor) =>
      matchSearch(
        [
          contributor.name,
          contributor.login ?? "",
          contributor.bio,
          ...contributor.organizations.map((o) => o.name),
        ],
        query,
      ),
    );

    results.sort((l, r) => {
      if (contributorSort === "totalContributions")
        return r.totalContributions - l.totalContributions;
      if (contributorSort === "prCount") return r.prCount - l.prCount;
      return l.name.localeCompare(r.name);
    });

    return results;
  }, [contributors, contributorSort, query]);

  // Rank and bar length always reflect merged PRs, whatever the list is sorted by.
  const ledger = <T extends { id: string; prCount: number }>(items: T[]) => {
    const byPrs = [...items].sort((l, r) => r.prCount - l.prCount);
    return {
      rankById: new Map(byPrs.map((item, index) => [item.id, index + 1])),
      maxPrCount: byPrs[0]?.prCount ?? 0,
    };
  };

  return (
    <>
      <OssHero stats={data.stats} />

      <main className="wrap pb-24 pt-12 md:pt-16">
        <OssLatestMerges />

        <TabBar
          label="Open source views"
          tabs={TABS}
          active={activeTab}
          onChange={(tab) => {
            setActiveTab(tab);
            setSearchQuery("");
          }}
        />

        <div className="mt-8">
          {activeTab === "organizations" && (
            <OssOrganizationsPanel
              {...ledger(organizations)}
              onOrganizationTagChange={setOrganizationTag}
              onOrgSortChange={setOrgSort}
              onSearchQueryChange={setSearchQuery}
              organizationTag={organizationTag}
              organizations={filteredAndSortedOrganizations}
              orgSort={orgSort}
              searchQuery={searchQuery}
            />
          )}

          {activeTab === "contributors" && (
            <OssContributorsPanel
              {...ledger(contributors)}
              contributorSort={contributorSort}
              contributors={filteredAndSortedContributors}
              onContributorSortChange={setContributorSort}
              onSearchQueryChange={setSearchQuery}
              searchQuery={searchQuery}
            />
          )}
        </div>
      </main>
    </>
  );
}
