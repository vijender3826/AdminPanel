"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "_id", label: "Question ID" },
  {
    key: "title",
    key2: "text",
    label: "Question",
    sortable: true,
    joiner: " • ",
    fallback: "No question text",
  },
  {
    key: "category",
    label: "Category",
    sortable: true,
    transform: "capitalize",
  },
  {
    key: "priority",
    label: "Priority",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: {
      type: "label",
      // options: ["low", "medium", "high", "urgent"],
    },
    transform: "uppercase",
  },
  {
    key: "status",
    label: "Status",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: {
      type: "label",
      // options: ["open", "in_progress", "resolved", "closed"],
    },
    transform: "uppercase",
  },
  {
    key: "createdAt",
    label: "Created On",
    sortable: true,
    isDateTime: true,
  },
  {
    key: "updatedAt",
    label: "Last Updated On",
    sortable: true,
    isDateTime: true,
  },
];

const filterOptions = [
  { label: "Question", value: "title" },
  { label: "Category", value: "category" },
  { label: "Priority", value: "priority" },
  { label: "Status", value: "status" },
];

const Page: React.FC = () => {
  const formType = "Question";
  const endpoint = endpoints[formType]?.url ?? formType;
  const { data, loading, error } = useFetch(endpoint);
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
