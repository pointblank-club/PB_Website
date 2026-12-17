import type { OrganizationView } from "@/components/oss/types";
import OssAvatar from "@/components/oss/widgets/OssAvatar";
import OssRow from "@/components/oss/widgets/OssRow";
import {
  getContributorGithubUrl,
  getOrganizationGithubUrl,
} from "@/components/oss/utils";

export default function OssOrganizationRow({
  organization,
  rank,
  maxPrCount,
}: {
  organization: OrganizationView;
  rank: number;
  maxPrCount: number;
}) {
  return (
    <OssRow
      rank={rank}
      avatar={
        <OssAvatar
          login={organization.name}
          name={organization.name}
          platform={organization.platform}
          avatarUrl={organization.avatarUrl}
          size={28}
        />
      }
      name={organization.name}
      href={getOrganizationGithubUrl(organization.name, organization.url)}
      prCount={organization.prCount}
      maxPrCount={maxPrCount}
      related={organization.contributors.map((contributor) => ({
        label: contributor.name,
        href: getContributorGithubUrl(contributor),
      }))}
    />
  );
}
