"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

// Web CMS Contact Columns
const columns = [
  { key: "name", label: "Name", sortable: true },
  { key: "email", label: "Email", sortable: true },
  { key: "phone", label: "Phone" },
  { key: "message", label: "Message" },
  { key: "status", label: "Status", sortable: true },
  { key: "createdAt", label: "Created At", sortable: true, isDateTime: true },
];

// Filter options
const filterOptions = [
  { label: "Status", value: "status" },
  { label: "Name", value: "name" },
  { label: "Email", value: "email" },
];

const Page: React.FC = () => {
  const formType = "Web CMS Contact";

  const { data, loading, error } = useFetch(endpoints[formType]?.url);
  const updatedData = data?.data || [];
  const paginationData = data?.pagination;

  let operationsAllowed = endpoints[formType]?.operations || {};
  operationsAllowed = { ...operationsAllowed, delete: true, edit: true };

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
