"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "_id", label: "Ticket ID" },
  { key: "requesterName", label: "Customer Name" },
  { key: "requesterNumber", label: "Customer Contact" },
  { key: "assigneeName", label: "Support Agent" },
  { key: "assigneeEmail", label: "Agent Email" },
  {
    key: "dueDate",
    label: "Resolution Deadline",
    isDateTime: true,
    sortable: true,
  },
  {
    key: "createdAt",
    label: "Ticket Created",
    isDateTime: true,
    sortable: true,
  },
  {
    key: "priority",
    sortable: true,
    isMultiPurpose: true,
    label: "Priority Level",
    multiPurposeProps: { type: "label" },
  },
  {
    key: "status",
    sortable: true,
    isMultiPurpose: true,
    label: "Ticket Status",
    multiPurposeProps: { type: "label" },
  },
];

const filterOptions = [
  { label: "Ticket ID", value: "_id" },
  { label: "Priority", value: "priority" },
  { label: "Ticket Status", value: "status" },
];

const Page: React.FC = () => {
  const formType = "Customer Support";
  const { data, loading, error } = useFetch(endpoints[formType]?.url);
  const updatedData = data?.data?.result;
  const paginationData = data?.data?.pagination;
  let operationsAllowed = endpoints[formType]?.operations;
  operationsAllowed = { ...operationsAllowed, create: false, delete: false };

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
