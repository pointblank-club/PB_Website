export type ContributionTag = "gsoc" | "lfx" | "both" | "none";

export interface OssStats {
  totalMergedPRs: number;
  totalCommits: number;
  totalContributions: number;
  totalOrganizations: number;
  totalContributors: number;
}

export interface OssOrganization {
  id: string;
  name: string;
  url?: string;
  description?: string;
  prCount: number;
  commitCount: number;
  totalContributions: number;
  contributorCount: number;
  contributorIds: string[];
  tag: ContributionTag;
}

export interface OssContributor {
  id: string;
  name: string;
  login?: string;
  handle?: string;
  url?: string;
  bio?: string;
  prCount: number;
  commitCount: number;
  totalContributions: number;
  organizationIds: string[];
  totalOrganizations: number;
}

export type NormalizedOssOrganization = OssOrganization;

export type NormalizedOssContributor = OssContributor;

export interface NormalizedOssData {
  lastUpdated?: string;
  stats: OssStats;
  organizations: NormalizedOssOrganization[];
  contributors: NormalizedOssContributor[];
  pullRequests: Array<never>;
}

export function createEmptyOssResponse(): NormalizedOssData {
  return {
    lastUpdated: new Date().toISOString(),
    stats: {
      totalMergedPRs: 0,
      totalCommits: 0,
      totalContributions: 0,
      totalOrganizations: 0,
      totalContributors: 0,
    },
    organizations: [],
    contributors: [],
    pullRequests: [],
  };
}
