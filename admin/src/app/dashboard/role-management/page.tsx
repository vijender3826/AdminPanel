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
  { key: "_id", label: "Role ID" },
  { key: "name", label: "Role Name", sortable: true },
  { key: "description", label: "Description", sortable: true },
  { key: "createdAt", label: "Created On", sortable: true, isDateTime: true },
  { key: "updatedAt", label: "Last Modified", isDateTime: true },
];

const filterOptions = [
  { label: "Role", value: "name" },
  { label: "Desc.", value: "description" },
];

const Page: React.FC = () => {
  const formType = "Role";
  const { data, loading, error } = useFetch(endpoints[formType].url);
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
