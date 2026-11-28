"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

// Web CMS FAQs Columns
const columns = [
  { key: "question", label: "Question", sortable: true },
  { key: "answer", label: "Answer" },
  { key: "category", label: "Category", sortable: true },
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
  { label: "Question", value: "question" },
  { label: "Category", value: "category" },
  { label: "Status", value: "isActive" },
];

const Page: React.FC = () => {
  const formType = "Web CMS FAQs";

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
