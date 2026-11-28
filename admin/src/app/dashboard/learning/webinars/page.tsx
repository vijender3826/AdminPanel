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
  { key: "category", label: "Category" },
  { key: "hostingPlatform", label: "Platform" },
  { key: "price", label: "Price" },
  { key: "isFree", label: "Free?" },
  { key: "commissionEnabled", label: "Commission?" },
  { key: "commissionRate", label: "Commission %" },
  { key: "status", label: "Status", isMultiPurpose: true, multiPurposeProps: { type: "label" } },
  { key: "scheduleAt", label: "Schedule", isDateTime: true },
];

const filterOptions = [
  { label: "Title", value: "title" },
  { label: "Category", value: "category" },
  { label: "Status", value: "status" },
];

const Page = () => {
  const formType = "Webinars";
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
