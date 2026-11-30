"use client";

import type {
  ContributorSortOptionId,
  ContributorView,
} from "@/components/oss/types";
import { CONTRIBUTOR_SORT_OPTIONS } from "@/components/oss/utils";
import OssListPanel from "@/components/oss/modules/OssListPanel";
import OssContributorRow from "@/components/oss/widgets/OssContributorRow";
import OssFilterGroup from "@/components/oss/widgets/OssFilterGroup";

export default function OssContributorsPanel({
  rankById,
  maxPrCount,
  contributorSort,
  contributors,
  onContributorSortChange,
  onSearchQueryChange,
  searchQuery,
}: {
  rankById: Map<string, number>;
  maxPrCount: number;
  contributorSort: ContributorSortOptionId;
  contributors: ContributorView[];
  onContributorSortChange: (value: ContributorSortOptionId) => void;
  onSearchQueryChange: (value: string) => void;
  searchQuery: string;
}) {
  return (
    <OssListPanel
      searchPlaceholder="Search contributors"
      emptyMessage="No contributors found matching your criteria."
      items={contributors}
      searchQuery={searchQuery}
      onSearchQueryChange={onSearchQueryChange}
      filters={({ close }) => (
        <OssFilterGroup
          activeId={contributorSort}
          options={CONTRIBUTOR_SORT_OPTIONS}
          onChange={(value) => {
            onContributorSortChange(value);
            close();
          }}
        />
      )}
      renderItem={(contributor) => (
        <OssContributorRow
          key={contributor.id}
          contributor={contributor}
          rank={rankById.get(contributor.id) ?? 0}
          maxPrCount={maxPrCount}
        />
      )}
    />
  );
}
