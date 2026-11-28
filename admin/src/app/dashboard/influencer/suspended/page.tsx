"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

// ----------------- INFLUENCER MODEL COLUMNS -----------------
const columns = [
  // 🔹 Application
  { key: "_id", label: "Application ID" },

  // 🔹 Influencer (from userId)
  { key: "userId.firstName", label: "First Name" },
  { key: "userId.lastName", label: "Last Name" },
  { key: "userId.username", label: "Username" },
  { key: "userId.email", label: "Email" },
  { key: "userId.mobile", label: "Mobile" },

  // 🔹 Influencer stats
  { key: "platforms.instagram.handle", label: "IG Handle" },
  { key: "followers", label: "Total Followers" },
  { key: "engagementRate", label: "Engagement Rate (%)" },
  { key: "niches", label: "Niches", isArray: true },
  { key: "languages", label: "Languages", isArray: true },

  // 🔹 Status
  {
    key: "status",
    label: "Influencer Status",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: {
      type: "select",
      options: ["pending", "approved", "rejected", "suspended"],
    },
  },
  {
    key: "isApproved",
    label: "Approved?",
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },

  // 🔹 Created date
  {
    key: "createdAt",
    label: "Applied At",
    isDateTime: true,
    sortable: true,
  },
];

// ------------------- FILTER OPTIONS -------------------
const filterOptions = [
  { label: "Influencer ID", value: "_id" },
  { label: "User ID", value: "userId" },
  { label: "Bio", value: "bio" },
  { label: "Niches", value: "niches" },
  { label: "Languages", value: "languages" },
  { label: "Instagram Handle", value: "platforms.instagram.handle" },
  { label: "Status", value: "status" },
];

const Page: React.FC = () => {
  const formType = "Influencer_suspended"; // change based on route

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
