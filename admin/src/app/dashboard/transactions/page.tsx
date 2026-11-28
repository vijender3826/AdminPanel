"use client";

import React from "react";
import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "transactionId", label: "Transaction ID" },
  { key: "userId.firstName", label: "User", isNested: true, nestedKey: "firstName" },
  { key: "userId.email", label: "User Email" },
  { key: "userId.mobile", label: "User Mobile" },
  { key: "type", label: "Type" },
  { key: "source", label: "Source" },
  { key: "amount", label: "Amount", isCurrency: true },
  { key: "status", label: "Status", isMultiPurpose: true, multiPurposeProps: { type: "label" } },
  { key: "paymentMethod", label: "Payment Method" },
  { key: "createdAt", label: "Created", isDateTime: true },
];

const filterOptions = [
  { label: "Status", value: "status" },
  { label: "Type", value: "type" },
  { label: "Source", value: "source" },
  { label: "Payment Method", value: "paymentMethod" },
];

const Page = () => {
  const formType = "Transactions";
  const { data, loading, error } = useFetch(endpoints[formType]?.url);
  const updatedData = data?.data?.transactions;
  const paginationData = data?.data?.pagination;
  const operationsAllowed = endpoints[formType]?.operations;

  if (loading && !updatedData && !error) return <Loader />;

  return (
    <AuthGuard>
      <Wrapper>
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2">Payment Transactions</h1>
          <p className="text-gray-600">Monitor and manage all payment transactions across campaigns and shoutouts</p>
        </div>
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
