"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "_id", label: "Educator ID" },
  { key: "userId._id", label: "User ID" },
  { key: "specialization", label: "Specialization" },
  { key: "bio", label: "Bio" },
  { key: "qualifications", label: "Qualifications" },
  { key: "userId.firstName", label: "First Name" },
  { key: "userId.lastName", label: "Last Name" },
  { key: "userId.email", label: "Email" },
  { key: "userId.mobile", label: "Mobile" },
  { key: "userId.gender", label: "Gender" },
  { key: "experienceYears", label: "Experience (Years)" },
  { key: "rating", label: "Rating" },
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
  { key: "userId.status", label: "User Status" },
];

const filterOptions = [
  { label: "Educator ID", value: "_id" },
  { label: "User ID", value: "userId" },
  { label: "Specialization", value: "specialization" },
  { label: "Bio", value: "bio" },
  { label: "Qualifications", value: "qualifications" },
  { label: "Status", value: "status" },
];

const Page: React.FC = () => {
  const formType = "Educator_admin";

  const { data, loading, error } = useFetch(endpoints[formType]?.url);
  const updatedData = data?.data?.result || [];
  const paginationData = data?.data?.pagination;

  let operationsAllowed = endpoints[formType]?.operations || {};
  operationsAllowed = { ...operationsAllowed, create: true, delete: true };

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
