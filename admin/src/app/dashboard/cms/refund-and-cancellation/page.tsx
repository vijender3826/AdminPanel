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
  { key: "image", label: "Image", urlLink: true },
  { key: "content", label: "Content", stripHtml: true },
  {
    key: "status",
    label: "Status",
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  { key: "seo.metaTitle", label: "SEO Title" },
  { key: "seo.metaDescription", label: "SEO Description" },
  { key: "createdAt", label: "Created", isDateTime: true, sortable: true },
  { key: "updatedAt", label: "Updated", isDateTime: true, sortable: true },
];

const filterOptions = [
  { label: "Title", value: "title" },
  { label: "Status", value: "status" },
];

const Page = () => {
  const formType = "Refund & Cancellation";
  const { data, loading, error } = useFetch(endpoints[formType]?.url);
  const updatedData = data?.data?.result;
  const paginationData = data?.data?.pagination;
  const operationsAllowed = {
    ...endpoints[formType]?.operations,
    create: !(updatedData?.length > 0),
  };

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
