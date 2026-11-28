"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "_id", label: "ID" },
  { key: "pageSlug", label: "Page Slug" },
  { key: "siteTitleTemplate", label: "Title Template" },
  { key: "metaTitle", label: "Meta Title" },
  { key: "metaDescription", label: "Meta Description" },
  { key: "canonicalUrl", label: "Canonical URL" },
  { key: "googleTagManagerId", label: "GTM ID" },
  { key: "googleTagManagerHeadId", label: "GTM Head" },
  { key: "googleTagManagerBodyId", label: "GTM Body" },
  { key: "instagramUrl", label: "Instagram URL" },
  { key: "youtubeUrl", label: "YouTube URL" },
  { key: "linkedinUrl", label: "LinkedIn URL" },
  { key: "robotsTxt", label: "Robots.txt" },
  { key: "sitemapXml", label: "Sitemap.xml" },
  { key: "noIndex", label: "No Index" },
  { key: "createdAt", label: "Created", isDateTime: true, sortable: true },
];

const filterOptions = [
  { label: "Page Slug", value: "pageSlug" },
  { label: "Meta Title", value: "metaTitle" },
];

const Page = () => {
  const formType = "SEO Meta";
  const { data, loading, error } = useFetch(endpoints[formType]?.url);
  const updatedData = data?.data?.result;
  const paginationData = data?.data?.pagination;
  const operationsAllowed = endpoints[formType]?.operations;

  if (loading && !updatedData && !error) return <Loader />;

  return (
    <AuthGuard>
      <Wrapper>
        <TableComponent
          type={formType}
          columns={columns}
          data={updatedData}
          filterOptions={filterOptions}
          pagination_data={paginationData}
          operationsAllowed={operationsAllowed}
        />
      </Wrapper>
    </AuthGuard>
  );
};

export default Page;
