"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  {
    image: true,
    key: "title",
    label: "Title",
    imageWithKey: "image",
  },
  { key: "description", label: "Description" },
  { key: "linkUrl", label: "Link Url", sortable: true },
  { key: "buttonText", label: "buttonText", sortable: true },
  { key: "priority", label: "Priority", sortable: true },
  { key: "type", label: "Type", sortable: true },
  { key: "priority", label: "Priority", sortable: true },
  {
    key: "status",
    label: "Status",
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  { key: "createdAt", label: "Created", isDateTime: true, sortable: true },
];

const filterOptions = [
  { label: "Title", value: "title" },
  { label: "Type", value: "type" },
  { label: "Status", value: "status" },
];

const Page = () => {
  const formType = "Banner";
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
