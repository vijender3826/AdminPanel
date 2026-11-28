"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "_id", label: "Report ID", sortable: false },
  { key: "reason", label: "Reported Reason", sortable: true },
  {
    key: "severity",
    label: "Severity Level",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  {
    key: "status",
    label: "Status",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  { key: "ipAddress", label: "IP Address", sortable: false },
  { key: "coordinates[0]", label: "Latitude", sortable: false },
  { key: "coordinates[1]", label: "Longitude", sortable: false },
  { key: "userDetails.name", label: "Reporter Name", sortable: true },
  { key: "userDetails.role", label: "Reporter Role", sortable: true },
  { key: "userDetails.email", label: "Email Address", sortable: true },
  { key: "userDetails.mobile", label: "Mobile Number", sortable: false },
  {
    key: "reviewedAt",
    label: "Reviewed At",
    sortable: true,
    isDateTime: true,
    fallback: "Yet not resolved",
  },
  {
    key: "createdAt",
    label: "Created At",
    sortable: true,
    isDateTime: true,
    fallback: "Yet not resolved",
  },
];

const filterOptions = [
  { label: "Report ID", value: "_id" },
  { label: "Reason", value: "reason" },
  { label: "Status", value: "status" },
  { label: "Severity", value: "severity" },
];

const Page: React.FC = () => {
  const formType = "Abuse Reports";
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
