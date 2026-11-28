"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "_id", label: "Voucher ID" },
  { key: "skuId", label: "SKU" },
  { key: "provider", label: "Provider" },
  { key: "faceValue", label: "Face Value" },
  { key: "costCoins", label: "Cost (Coins)" },
  { key: "status", label: "Status", sortable: true },
  { key: "user", label: "User" },
  { key: "expiresAt", label: "Expires", isDateTime: true },
  { key: "createdAt", label: "Created", isDateTime: true },
];

const filterOptions = [
  { label: "SKU", value: "skuId" },
  { label: "Provider", value: "provider" },
  { label: "Status", value: "status" },
];

const Page = () => {
  const formType = "Voucher Catalog";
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
