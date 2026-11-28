"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "_id", label: "Transaction ID" },
  { key: "user", label: "User ID" },
  { key: "type", label: "Type", sortable: true },
  { key: "source", label: "Source", sortable: true },
  { key: "coins", label: "Coins", sortable: true },
  { key: "balanceAfter", label: "Balance After" },
  { key: "referenceId", label: "Reference" },
  { key: "createdAt", label: "Created", isDateTime: true },
];

const filterOptions = [
  { label: "Type", value: "type" },
  { label: "Source", value: "source" },
  { label: "User", value: "user" },
];

const Page = () => {
  const formType = "Reward Transactions";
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
