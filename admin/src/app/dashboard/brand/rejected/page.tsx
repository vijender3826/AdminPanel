"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

// ----------------- COMPLETE MODEL COLUMNS -----------------
// ----------------- COMPLETE MODEL COLUMNS -----------------
const columns = [
  // 🔹 BRAND INFO FIRST
  { key: "_id", label: "Brand ID" },
  { key: "companyName", label: "Company Name" },
  { key: "website", label: "Website" },
  { key: "industry", label: "Industry" },
  { key: "companyBio", label: "Company Bio" },
  {
    key: "status",
    sortable: true,
    isMultiPurpose: true,
    label: "Brand Status",
    multiPurposeProps: {
      type: "select",
      options: ["pending", "approved", "rejected", "suspended"],
    },
  },
  {
    key: "createdAt",
    label: "Brand Created At",
    isDateTime: true,
    sortable: true,
  },
  {
    key: "updatedAt",
    label: "Brand Updated At",
    isDateTime: true,
    sortable: true,
  },

  // 🔹 THEN USER INFO (NESTED userId)
  { key: "userId._id", label: "User ID" },
  { key: "userId.firstName", label: "User First Name" },
  { key: "userId.lastName", label: "User Last Name" },
  { key: "userId.email", label: "User Email" },
  { key: "userId.mobile", label: "User Mobile" },
  {
    key: "userId.status",
    label: "User Status",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  {
    key: "userId.verificationStatus",
    label: "User Verification Status",
    sortable: true,
  },
  {
    key: "userId.createdAt",
    label: "User Created At",
    isDateTime: true,
    sortable: true,
  },
  {
    key: "userId.updatedAt",
    label: "User Updated At",
    isDateTime: true,
    sortable: true,
  },
];

// ------------------- FILTER OPTIONS -------------------
const filterOptions = [
  { label: "Brand ID", value: "_id" },
  { label: "Company Name", value: "companyName" },
  { label: "Industry", value: "industry" },
  { label: "GSTIN", value: "gstin" },
  { label: "PAN", value: "pan" },
  { label: "MSME", value: "msme" },
  { label: "Status", value: "status" },
  { label: "City", value: "address.city" },
];

const Page: React.FC = () => {
  const formType = "Brand_rejected";

  const { data, loading, error } = useFetch(endpoints[formType]?.url);

  const updatedData = data?.data?.result || [];
  const paginationData = data?.data?.pagination;

  let operationsAllowed = endpoints[formType]?.operations || {};
  operationsAllowed = { ...operationsAllowed, create: false, delete: false };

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
