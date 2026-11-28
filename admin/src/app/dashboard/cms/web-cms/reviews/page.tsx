"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

// Web CMS Reviews Columns
const columns = [
  { key: "name", label: "Reviewer Name", sortable: true },
  { key: "role", label: "Role", sortable: true },
  { key: "message", label: "Review Message" },
  { key: "imageUrl", label: "Image", image: true },
  { key: "displayOrder", label: "Display Order", sortable: true },
  {
    key: "isActive",
    label: "Status",
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  { key: "createdAt", label: "Created At", sortable: true, isDateTime: true },
];

// Filter options
const filterOptions = [
  { label: "Reviewer Name", value: "name" },
  { label: "Role", value: "role" },
  { label: "Status", value: "isActive" },
];

const Page: React.FC = () => {
  const formType = "Web CMS Reviews";

  const { data, loading, error } = useFetch(endpoints[formType]?.url);
  const updatedData = data?.data || [];
  const paginationData = data?.pagination;

  let operationsAllowed = endpoints[formType]?.operations || {};
  operationsAllowed = { ...operationsAllowed, create: true, delete: true };

  if (loading && !updatedData && !error) return <Loader />;

  return (
    <AuthGuard>
      <Wrapper>
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Manage Reviews
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Add, edit, and manage customer testimonials and reviews displayed on the homepage.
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
