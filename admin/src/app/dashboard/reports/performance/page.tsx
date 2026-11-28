"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "employeeName", label: "Employee", sortable: true },
  { key: "role", label: "Role", sortable: true },
  { key: "target", label: "Target", sortable: true },
  { key: "achievement", label: "Achievement", sortable: true },
  { key: "achievementPercent", label: "Achievement %", sortable: true },
  {
    key: "evaluatedOn",
    label: "Evaluated On",
    sortable: true,
    isDate: true,
  },
];

const filterOptions = [
  { label: "Employee", value: "employeeName" },
  { label: "Role", value: "role" },
];

const Page: React.FC = () => {
  const formType = "Performance Report";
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
