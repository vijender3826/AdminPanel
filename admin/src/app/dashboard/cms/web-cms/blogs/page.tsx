"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

// Web CMS Blogs Columns
const columns = [
  { key: "title", label: "Blog Title", sortable: true },
  { key: "slug", label: "Slug", sortable: true },
  { key: "description", label: "Description" },
  { key: "category", label: "Category", sortable: true },
  { key: "imageUrl", label: "Image", image: true },
  { key: "readTime", label: "Read Time (min)", sortable: true },
  {
    key: "isFeature",
    label: "Featured",
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  { key: "displayOrder", label: "Display Order", sortable: true },
  {
    key: "isActive",
    label: "Status",
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  { key: "date", label: "Published Date", sortable: true, isDateTime: true },
];

// Filter options
const filterOptions = [
  { label: "Title", value: "title" },
  { label: "Category", value: "category" },
  { label: "Featured", value: "isFeature" },
  { label: "Status", value: "isActive" },
];

const Page: React.FC = () => {
  const formType = "Web CMS Blogs";

  const { data, loading, error } = useFetch(endpoints[formType]?.url);
  const updatedData = data?.data || [];
  const paginationData = data?.pagination;

  let operationsAllowed = endpoints[formType]?.operations || {};
  operationsAllowed = { ...operationsAllowed, create: true, delete: true };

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
