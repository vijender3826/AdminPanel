"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "_id", label: "ID" },
  { key: "name", label: "Agent Name", sortable: true },
  { key: "email", label: "Agent Email ID", sortable: true },
  { key: "activeTickets", label: "Active Tickets", sortable: true },
  { key: "resolvedTickets", label: "Resolved Tickets", sortable: true },
  { key: "skills", label: "Skills", sortable: true },
  {
    key: "availability",
    sortable: true,
    isMultiPurpose: true,
    label: "Availability",
    multiPurposeProps: {
      type: "select",
      options: ["true", "false"],
    },
  },
];

const filterOptions = [
  { label: "Agent ID", value: "_id" },
  { label: "Name", value: "name" },
  { label: "Email", value: "email" },
];

const Page: React.FC = () => {
  const formType = "Agent";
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
