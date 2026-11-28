"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import { useAuth } from "@/context/AuthContext";
import Wrapper from "@/components/common/Wrapper";
import { getAccessPoints } from "@/hooks/general";
import TableComponent from "@/components/common/Table";

const columns = [
  {
    key: "_id",
    label: "User ID",
    transform: "uppercase",
  },
  {
    label: "Name",
    key: "username",
    sortable: true,
    prefix: "👤 ",
    transform: "capitalize",
  },
  {
    key: "email",
    label: "Email Address",
    sortable: true,
    prefix: "📧 ",
    transform: "lowercase",
  },
  {
    key: "role",
    prefix: "🔐 ",
    sortable: true,
    label: "Account Type",
    transform: "capitalize",
  },
  {
    key: "status",
    label: "Account Status",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  { key: "createdAt", label: "Created On", sortable: true, isDateTime: true },
  {
    key: "updatedAt",
    label: "Last Modified",
    sortable: true,
    isDateTime: true,
  },
];

const filterOptions = [
  { label: "Name", value: "name" },
  { label: "Email", value: "email" },
];

const Page: React.FC = () => {
  const formType = "Employee";
  const { data, loading, error } = useFetch(formType);
  const updatedData = data?.data.result;
  const paginationData = data?.data.pagination;

  const { user } = useAuth();
  let operationsAllowed =
    endpoints[formType]?.operations || getAccessPoints(user, formType);
  operationsAllowed = { ...operationsAllowed, delete: false };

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
