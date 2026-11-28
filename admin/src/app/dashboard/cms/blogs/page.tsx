"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "_id", label: "ID" },
  { key: "title", label: "Title" },
  { key: "slug", label: "Slug" },
  { key: "categoryName", label: "Category" },
  {
    key: "isPublished",
    label: "Published",
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  { key: "publishedAt", label: "Published At", isDateTime: true },
  { key: "createdAt", label: "Created", isDateTime: true, sortable: true },
];

const filterOptions = [
  { label: "Title", value: "title" },
  { label: "Slug", value: "slug" },
  { label: "Category", value: "categoryName" },
];

const Page = () => {
  const formType = "Blog";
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
