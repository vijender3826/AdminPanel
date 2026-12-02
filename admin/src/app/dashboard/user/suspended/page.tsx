"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

// ----------------- USER MODEL COLUMNS -----------------
const columns = [
  { key: "username", label: "User ID", image: true, imageWithKey: "avatar" },
  { key: "firstName", label: "Name", key2: "lastName", sortable: true },
  { key: "email", label: "Email", sortable: true },
  {
    key2: "mobile",
    label: "Mobile",
    sortable: true,
    key: "countryCode",
  },
  { key: "gender", label: "Gender", sortable: true },
  {
    key: "isEmailVerified",
    label: "Email Verified",
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  {
    key: "isMobileVerified",
    label: "Mobile Verified",
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  {
    key: "status",
    label: "Account Status",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: {
      type: "select",
      options: ["active", "inactive", "suspended", "pending_verification"],
    },
  },
  {
    key: "role",
    label: "Role",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: {
      type: "select",
      options: ["general_user", "influencer", "brand", "videographer"],
    },
  },
  {
    key: "verificationStatus",
    label: "Verified",
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },

  // ACTIVITY
  { key: "lastLoginAt", label: "Last Login", isDateTime: true },
  { key: "lastActiveAt", label: "Last Active", isDateTime: true },

  // REFERRAL
  { key: "referralCode", label: "Referral Code" },
  { key: "referredBy", label: "Referred By" },

  // DATES
  { key: "createdAt", label: "Created At", sortable: true, isDateTime: true },
  { key: "updatedAt", label: "Updated At", sortable: true, isDateTime: true },
];

// ------------------- FILTER OPTIONS -------------------
const filterOptions = [
  { label: "User ID", value: "_id" },
  { label: "First Name", value: "firstName" },
  { label: "Email", value: "email" },
  { label: "Mobile", value: "mobile" },
  { label: "Account Status", value: "status" },
  { label: "Role", value: "role" },
];

const Page: React.FC = () => {
  const formType = "User_suspended";

  const { data, loading, error } = useFetch(endpoints[formType]?.url);
  const updatedData = data?.data?.result || [];
  const paginationData = data?.data?.pagination;

  let operationsAllowed = endpoints[formType]?.operations || {};
  operationsAllowed = { ...operationsAllowed, create: false };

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
