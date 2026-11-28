"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "_id", label: "Shipment ID" },
  { key: "campaignName", label: "Campaign" },
  { key: "campaignType", label: "Type" },
  { key: "assigneeName", label: "Owner" },
  { key: "assigneeType", label: "Role" },
  { key: "provider", label: "Provider" },
  { key: "awb", label: "AWB" },
  { key: "trackingId", label: "Tracking ID" },
  {
    key: "status",
    label: "Status",
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  { key: "createdAt", label: "Created", isDateTime: true },
];

const filterOptions = [
  { label: "Campaign", value: "campaignName" },
  { label: "Status", value: "status" },
  { label: "Owner", value: "assigneeName" },
  { label: "Provider", value: "provider" },
];

const Page = () => {
  const formType = "Campaign Shipments";
  const { data, loading, error } = useFetch(formType);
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
