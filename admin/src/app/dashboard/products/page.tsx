"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import { useAuth } from "@/context/AuthContext";
import Wrapper from "@/components/common/Wrapper";
import { getAccessPoints } from "@/hooks/general";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "_id", label: "Product ID", sortable: true },
  { key: "name", label: "Product Name", sortable: true },
  { key: "code", label: "Product Code", sortable: true },
  {
    key: "description",
    label: "Description",
    sortable: false,
    isTruncated: true,
  },
  {
    key: "featured",
    label: "Featured",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  {
    key: "active",
    label: "Status",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: {
      type: "select",
      options: ["true", "false"],
    },
  },
  { key: "createdAt", label: "Created At", sortable: true, isDateTime: true },
  { key: "updatedAt", label: "Updated At", sortable: true, isDateTime: true },
];

const filterOptions = [
  { label: "Product Name", value: "name" },
  { label: "Product Code", value: "code" },
  { label: "Status", value: "active" },
  { label: "Featured", value: "featured" },
];

const Page: React.FC = () => {
  const formType = "Product";
  const { data, loading, error } = useFetch(formType);
  const updatedData = data?.data?.result;
  const paginationData = data?.data?.pagination;

  const { user } = useAuth();
  const operationsAllowed =
    endpoints[formType]?.operations || getAccessPoints(user, formType);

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
