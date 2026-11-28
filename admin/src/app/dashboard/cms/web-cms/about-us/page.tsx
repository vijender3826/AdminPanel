"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

// Web CMS About Us Columns
const columns = [
  { key: "title", label: "Title", sortable: true },
  { key: "description", label: "Description" },
  { key: "mainImageUrl", label: "Image", image: true },
  { key: "sectionType", label: "Section Type", sortable: true },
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
  { label: "Title", value: "title" },
  { label: "Section Type", value: "sectionType" },
  { label: "Status", value: "isActive" },
];

const Page: React.FC = () => {
  const formType = "Web CMS About Us";

  const { data, loading, error } = useFetch(endpoints[formType]?.url);
  const updatedData = data?.data || [];
  const paginationData = data?.pagination;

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
