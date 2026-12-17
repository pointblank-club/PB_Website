import type { ContributorView } from "@/components/oss/types";
import OssAvatar from "@/components/oss/widgets/OssAvatar";
import OssRow from "@/components/oss/widgets/OssRow";
import { getContributorGithubUrl } from "@/components/oss/utils";

export default function OssContributorRow({
  contributor,
  rank,
  maxPrCount,
}: {
  contributor: ContributorView;
  rank: number;
  maxPrCount: number;
}) {
  return (
    <OssRow
      rank={rank}
      avatar={
        <OssAvatar
          login={contributor.login}
          name={contributor.name}
          platform={contributor.platform}
          size={28}
        />
      }
      name={contributor.name}
      href={getContributorGithubUrl(contributor)}
      handle={contributor.login ? `@${contributor.login}` : undefined}
      prCount={contributor.prCount}
      maxPrCount={maxPrCount}
      related={contributor.organizations.map(
        (organization) => organization.name,
      )}
    />
  );
}
