"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

// ----------------- USER MODEL COLUMNS -----------------
const columns = [
  { key: "_id", label: "User ID" },
  { key: "firstName", label: "First Name" },
  { key: "lastName", label: "Last Name" },
  { key: "username", label: "Username" },
  { key: "email", label: "Email" },
  { key: "mobile", label: "Mobile" },
  { key: "countryCode", label: "Country Code" },

  // PROFILE
  { key: "bio", label: "Bio" },
  { key: "headline", label: "Headline" },
  { key: "location", label: "Location" },
  { key: "website", label: "Website" },
  { key: "avatar", label: "Avatar", isImage: true },

  // SOCIAL
  { key: "social.instagram", label: "Instagram" },
  { key: "social.twitter", label: "Twitter" },
  { key: "social.linkedin", label: "LinkedIn" },

  // VERIFICATION
  { key: "verificationStatus", label: "Verification Status" },
  { key: "isEmailVerified", label: "Email Verified" },
  { key: "isMobileVerified", label: "Mobile Verified" },
  { key: "accountVerificationId", label: "KYC Document Type" },
  {
    key: "accountVerificationDocument",
    label: "KYC Document",
    isDocument: true,
  },

  // ROLES

  // USER SYSTEM STATUS
  {
    key: "status",
    label: "Account Status",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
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
  { label: "Last Name", value: "lastName" },
  { label: "Email", value: "email" },
  { label: "Mobile", value: "mobile" },
  { label: "Username", value: "username" },
  { label: "Role", value: "roles" },
  { label: "Status", value: "status" },
  { label: "Verification Status", value: "verificationStatus" },
];

const Page: React.FC = () => {
  const formType = "User_pending_verification"; // Change based on route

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
