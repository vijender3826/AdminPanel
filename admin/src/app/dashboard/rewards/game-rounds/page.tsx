"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "_id", label: "Round ID" },
  { key: "user", label: "User ID" },
  { key: "gameType", label: "Game Type", sortable: true },
  { key: "outcome", label: "Outcome", sortable: true },
  { key: "prizeCoins", label: "Prize", sortable: true },
  { key: "state", label: "State", sortable: true },
  { key: "createdAt", label: "Created", isDateTime: true },
];

const filterOptions = [
  { label: "Game Type", value: "gameType" },
  { label: "Outcome", value: "outcome" },
  { label: "User", value: "user" },
];

const Page = () => {
  const formType = "Game Rounds";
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
