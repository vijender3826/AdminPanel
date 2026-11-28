"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

// ----------------- EDUCATOR MODEL COLUMNS -----------------
const columns = [
  { key: "_id", label: "Educator ID" },
  { key: "userId._id", label: "User ID" },

  // BASIC INFO
  { key: "specialization", label: "Specialization" },
  { key: "bio", label: "Bio" },

  // ARRAY FIELDS
  { key: "qualifications", label: "Qualifications" },
  { key: "userId.firstName", label: "First Name" },
  { key: "userId.lastName", label: "last Name" },
  { key: "userId.email", label: "Email" },
  { key: "userId.mobile", label: "Mobile" },
  { key: "userId.gender", label: "Gender" },

  // EXPERIENCE
  { key: "experienceYears", label: "Experience (Years)" },

  // RATING
  { key: "rating", label: "Rating" },

  // STATUS + DATES
  {
    key: "status",
    sortable: true,
    isMultiPurpose: true,
    label: "Status",
    multiPurposeProps: { type: "label" },
  },
  {
    key: "createdAt",
    label: "Created At",
    isDateTime: true,
    sortable: true,
  },
  {
    key: "updatedAt",
    label: "Updated At",
    isDateTime: true,
    sortable: true,
  },
];

// ------------------- FILTER OPTIONS -------------------
const filterOptions = [
  { label: "Educator ID", value: "_id" },
  { label: "User ID", value: "userId" },
  { label: "Specialization", value: "specialization" },
  { label: "Bio", value: "bio" },
  { label: "Qualifications", value: "qualifications" },
  { label: "Status", value: "status" },
];

const Page: React.FC = () => {
  const formType = "Educator_approved"; // change for other pages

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
