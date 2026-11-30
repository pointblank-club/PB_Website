"use client";

import type {
  OrganizationSortOptionId,
  OrganizationTagFilter,
  OrganizationView,
} from "@/components/oss/types";
import {
  ORGANIZATION_SORT_OPTIONS,
  ORGANIZATION_TAG_OPTIONS,
  SHOW_ORGANIZATION_TAGS,
} from "@/components/oss/utils";
import OssListPanel from "@/components/oss/modules/OssListPanel";
import OssFilterGroup from "@/components/oss/widgets/OssFilterGroup";
import OssOrganizationRow from "@/components/oss/widgets/OssOrganizationRow";

export default function OssOrganizationsPanel({
  rankById,
  maxPrCount,
  onOrganizationTagChange,
  onOrgSortChange,
  onSearchQueryChange,
  organizationTag,
  orgSort,
  organizations,
  searchQuery,
}: {
  rankById: Map<string, number>;
  maxPrCount: number;
  onOrganizationTagChange: (value: OrganizationTagFilter) => void;
  onOrgSortChange: (value: OrganizationSortOptionId) => void;
  onSearchQueryChange: (value: string) => void;
  organizationTag: OrganizationTagFilter;
  orgSort: OrganizationSortOptionId;
  organizations: OrganizationView[];
  searchQuery: string;
}) {
  return (
    <OssListPanel
      searchPlaceholder="Search organizations"
      emptyMessage="No organizations found matching your criteria."
      items={organizations}
      searchQuery={searchQuery}
      onSearchQueryChange={onSearchQueryChange}
      filters={({ close }) => (
        <div className="space-y-1">
          <OssFilterGroup
            activeId={orgSort}
            options={ORGANIZATION_SORT_OPTIONS}
            onChange={(value) => {
              onOrgSortChange(value);
              close();
            }}
          />

          {SHOW_ORGANIZATION_TAGS && (
            <OssFilterGroup
              activeId={organizationTag}
              options={ORGANIZATION_TAG_OPTIONS}
              onChange={(value) => {
                onOrganizationTagChange(value);
                close();
              }}
              className="border-t border-rule pt-1"
            />
          )}
        </div>
      )}
      renderItem={(organization) => (
        <OssOrganizationRow
          key={organization.id}
          organization={organization}
          rank={rankById.get(organization.id) ?? 0}
          maxPrCount={maxPrCount}
        />
      )}
    />
  );
}
