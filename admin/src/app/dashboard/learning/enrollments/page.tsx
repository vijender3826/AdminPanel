"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "_id", label: "Enrollment ID" },
  { key: "course", label: "Course ID" },
  { key: "user", label: "User ID" },
  { key: "status", label: "Status", isMultiPurpose: true, multiPurposeProps: { type: "label" } },
  { key: "progress", label: "Progress %" },
  { key: "certificateUrl", label: "Certificate URL" },
  { key: "createdAt", label: "Created", isDateTime: true },
];

const filterOptions = [
  { label: "Course", value: "course" },
  { label: "User", value: "user" },
  { label: "Status", value: "status" },
];

const Page = () => {
  const formType = "Course Enrollments";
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
