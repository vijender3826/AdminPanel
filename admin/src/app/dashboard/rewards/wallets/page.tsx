"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "_id", label: "Wallet ID" },
  { key: "user", label: "User ID" },
  { key: "userName", label: "User Name" },
  { key: "userEmail", label: "User Email" },
  { key: "balanceCoins", label: "Balance", sortable: true },
  { key: "lifetimeEarned", label: "Lifetime Earned", sortable: true },
  { key: "lifetimeRedeemed", label: "Lifetime Redeemed", sortable: true },
  {
    key: "status",
    label: "Status",
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  { key: "updatedAt", label: "Updated", isDateTime: true },
];

const filterOptions = [
  { label: "User", value: "user" },
  { label: "Email", value: "userEmail" },
  { label: "Status", value: "status" },
];

const Page = () => {
  const formType = "Reward Wallets";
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
