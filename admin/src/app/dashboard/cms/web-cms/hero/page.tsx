"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "subtitleText", label: "Subtitle Text", sortable: true },
  { key: "mainTitle", label: "Main Title", sortable: true },
  { key: "buttonText", label: "Button Text" },
  {
    key: "isActive",
    label: "Status",
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  { key: "createdAt", label: "Created At", sortable: true, isDateTime: true },
];

const filterOptions = [
  { label: "Subtitle Text", value: "subtitleText" },
  { label: "Main Title", value: "mainTitle" },
  { label: "Status", value: "isActive" },
];

const Page: React.FC = () => {
  const formType = "Web CMS Hero Section";

  const { data, loading, error } = useFetch(endpoints[formType]?.url);
  
  // useFetch returns the entire response
  // Response structure: { statusCode, success, data: { result: [...], pagination: {...} } }
  const updatedData = data?.data?.result || [];
  const paginationData = data?.data?.pagination;

  let operationsAllowed = endpoints[formType]?.operations || {};
  operationsAllowed = { ...operationsAllowed, create: true, delete: true };

  if (loading && !updatedData && !error) return <Loader />;

  return (
    <AuthGuard>
      <Wrapper>
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Manage Hero Section
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Edit the main hero section that appears on your home page.
          </p>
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
