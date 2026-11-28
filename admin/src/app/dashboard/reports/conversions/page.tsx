"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "campaign", label: "Campaign", sortable: true },
  { key: "channel", label: "Channel", sortable: true },
  { key: "visits", label: "Visits", sortable: true },
  { key: "conversions", label: "Conversions", sortable: true },
  { key: "conversionRate", label: "Conversion %", sortable: true },
  {
    key: "reportedOn",
    label: "Reported On",
    sortable: true,
    isDate: true,
  },
];

const filterOptions = [
  { label: "Campaign", value: "campaign" },
  { label: "Channel", value: "channel" },
];

const Page: React.FC = () => {
  const formType = "Conversion Report";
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
