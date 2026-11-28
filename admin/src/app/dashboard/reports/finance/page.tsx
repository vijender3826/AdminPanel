"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "reportName", label: "Report", sortable: true },
  { key: "period", label: "Period", sortable: true },
  { key: "revenue", label: "Revenue", sortable: true, isCurrency: true },
  { key: "expense", label: "Expense", sortable: true, isCurrency: true },
  { key: "profit", label: "Profit", sortable: true, isCurrency: true },
  {
    key: "generatedOn",
    label: "Generated On",
    sortable: true,
    isDate: true,
  },
];

const filterOptions = [
  { label: "Report", value: "reportName" },
  { label: "Period", value: "period" },
];

const Page: React.FC = () => {
  const formType = "Finance Report";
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
