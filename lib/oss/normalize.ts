import { getContributorGithubUrl } from "@/components/oss/utils";
import type {
  ContributionPlatform,
  ContributorView,
  DashboardStats,
  OrganizationView,
  ContributorsResponse,
  OrgsResponse,
  StatsResponse,
} from "@/components/oss/types";

export interface DashboardData {
  stats: DashboardStats;
  organizations: OrganizationView[];
  contributors: ContributorView[];
}

export interface RawDashboardData {
  stats: StatsResponse;
  orgs: OrgsResponse;
  contributors: ContributorsResponse;
}

function getPreferredPlatform(
  platforms: ContributionPlatform[],
): ContributionPlatform | undefined {
  if (platforms.includes("github")) return "github";
  if (platforms.includes("gitlab")) return "gitlab";
  if (platforms.includes("linux")) return "linux";
  return undefined;
}

export function normalizeDashboardData(raw: RawDashboardData): DashboardData {
  const statsJson = raw.stats;
  const orgsJson = raw.orgs;
  const contributorsJson = raw.contributors;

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
    url: getContributorGithubUrl({ login: c.username, platform: getPreferredPlatform(c.platforms) }),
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
