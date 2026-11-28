"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "_id", label: "Request ID" },
  { key: "userName", label: "User Name" },
  { key: "userEmail", label: "User Email" },
  { key: "userMobile", label: "Mobile" },
  { key: "amount", label: "Amount", sortable: true, isCurrency: true },
  { key: "status", label: "Status", sortable: true },
  { key: "method", label: "Method" },
  { key: "bankName", label: "Bank" },
  { key: "accountNumber", label: "Account Number" },
  { key: "ifscCode", label: "IFSC" },
  { key: "paymentReference", label: "Reference" },
  { key: "transactionId", label: "Transaction ID" },
  { key: "processedAt", label: "Processed At", isDateTime: true },
  { key: "createdAt", label: "Requested At", isDateTime: true },
];

const filterOptions = [
  { label: "User", value: "userName" },
  { label: "Email", value: "userEmail" },
  { label: "Mobile", value: "userMobile" },
  { label: "Status", value: "status" },
  { label: "Method", value: "method" },
];

const Page = () => {
  const formType = "Withdrawal Requests";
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
